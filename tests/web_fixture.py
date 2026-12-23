"""Build a synthetic Ethernet trace with local TLS records and illustrative TCP framing."""
import ssl, struct, subprocess, tempfile, pathlib
pack=struct.pack
def checksum(b):
    b+=bytes(len(b)%2)
    s=sum(x[0] for x in struct.iter_unpack('!H',b))
    while s>>16:s=(s&65535)+(s>>16)
    return pack('!H',65535-s)

out=bytearray(pack('<IHHIIII',0xa1b2c3d4,2,4,0,0,65535,1))
ip=bytes([127,0,0,1])
request=b'GET /welcome HTTP/1.1\r\nHost: 127.0.0.1:43661\r\nUser-Agent: Go-http-client/1.1\r\nAccept-Encoding: gzip\r\nConnection: close\r\n\r\n'
reply=b'HTTP/1.1 200 OK\r\nContent-Length: 28\r\nContent-Type: text/plain; charset=utf-8\r\nConnection: close\r\n\r\nNetwork Studio training echo'
def exchange(port,items):
    seq=[100,500]
    ports=[port-6755,port]
    for d,b in items:
        segment=pack('!HHIIBBHHH',ports[d],ports[1-d],seq[d],seq[1-d],80,24,4096,0,0)+b
        seq[d]+=len(b)
        check=checksum(ip*2+pack('!HH',6,len(segment))+segment)
        hdr=pack('!BBHHHBBH',69,0,20+len(segment),1,16384,64,6,0)+ip*2
        frame=bytes(12)+b'\x08\x00'+hdr[:10]+checksum(hdr)+hdr[12:]+segment[:16]+check+segment[18:]
        out.extend(pack('<IIII',1700000000,len(out),len(frame),len(frame))+frame)
exchange(43661,[(0,request),(1,reply)])
with tempfile.TemporaryDirectory() as td:
    key=td+'/key'
    cert=td+'/cert'
    subprocess.run(['openssl','req','-x509','-newkey','ec','-pkeyopt','ec_paramgen_curve:P-256','-nodes','-subj','/CN=localhost','-keyout',key,'-out',cert],check=True)
    server=ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
    server.load_cert_chain(cert,key)
    client=ssl.create_default_context(cafile=cert)
    client.minimum_version=ssl.TLSVersion.TLSv1_3
    ci,co,si,so=[ssl.MemoryBIO() for _ in range(4)]
    c=client.wrap_bio(ci,co,server_hostname='localhost')
    s=server.wrap_bio(si,so,server_side=True)
    records=[]
    def pump(i):
        data=[co,so][i].read()
        if data:[si,ci][i].write(data)
        while data:
            n=5+int.from_bytes(data[3:5],'big')
            records.append((i,data[:n]))
            data=data[n:]
    for _ in range(4):
        for i,x in enumerate((c,s)):
            try:x.do_handshake()
            except ssl.SSLWantReadError:pass
            pump(i)
    c.write(request.replace(b'43661',b'43662'))
    pump(0)
    assert s.read().startswith(b'GET /welcome')
    s.write(reply)
    pump(1)
    assert c.read()==reply
    exchange(43662,records)
pathlib.Path('tests/Web-Lab.pcap').write_bytes(out)
