"""Generate the offline protocol showcase. Nothing is sent to a network."""
from pathlib import Path
from ipaddress import ip_address
from struct import pack
from sample import check, frame, ip

a, b = ip('192.0.2.1'), ip('198.51.100.1')
ma, mb = bytes.fromhex('020000000001'), bytes.fromhex('020000000002')
frames = [frame(1), frame(2)]
frames.append(b'\xff'*6+ma+pack('!HHHBBH',2054,1,2048,6,4,1)+ma+a+bytes(6)+b)


def add(proto, payload, reply=False):
    src, dst = (b, a) if reply else (a, b)
    offset = {6: 16, 17: 6, 1: 2}[proto]
    prefix = src+dst+pack('!BBH',0,proto,len(payload)) if proto != 1 else b''
    body = payload[:offset]+pack('!H',check(prefix+payload))+payload[offset+2:]
    hdr = pack('!BBHHHBBH4s4s',69,0,len(body)+20,len(frames),0,64,proto,0,src,dst)
    frames.append((ma+mb if reply else mb+ma)+b'\x08\x00'+hdr[:10]+pack('!H',check(hdr))+hdr[12:]+body)


def tcp(seq, ack, flags, data=b'', port=3389, reply=False):
    ports = (port,51000) if reply else (51000,port)
    add(6,pack('!HHIIBBHHH',*ports,seq,ack,80,flags,32768,0,0)+data,reply)


def udp(src, dst, data, reply=False):
    add(17,pack('!HHHH',src,dst,len(data)+8,0)+data,reply)


tcp(100,0,2)
tcp(800,101,18,reply=True)
tcp(101,801,16)
for _ in range(2):
    tcp(101,801,24,bytes.fromhex('030000130ee000000000000100080003000000'))
tcp(801,120,24,bytes.fromhex('030000130ed000000000000200080002000000'),reply=True)
tcp(999,77,24,b'\xff'*16+pack('!HBBHH4sB',29,1,4,64512,90,a,0),179)
for reply in (False,True):
    add(1,pack('!BBHHH',0 if reply else 8,0,0,11,1),reply)
question = bytes.fromhex('0464656d6f076578616d706c650000010001')
udp(51001,53,bytes.fromhex('c00101000001000000000000')+question)
udp(53,51001,bytes.fromhex('c00181800001000100000000')+question+bytes.fromhex('c00c000100010000003c0004')+b,True)
for msg in [1,2,3,5]:
    reply = msg in (2,5)
    data = bytes([1+reply,1,6,0])+pack('!I',123)+bytes(8)+(ip_address("192.0.2.25").packed if reply else bytes(4))+bytes(8)+ma+bytes(202)
    data += bytes.fromhex('638253633501')+bytes([msg])+(bytes.fromhex("3604c0000201330400000e10") if reply else b"")+bytes([255])
    udp(67 if reply else 68,68 if reply else 67,data,reply)
src, dst, target = [ip_address(x).packed for x in ('2001:db8::1','ff02::1:ff00:2','2001:db8::2')]
nd = bytes([135])+bytes(7)+target
checksum = check(src+dst+pack('!II',len(nd),58)+nd)
hdr = pack('!IHBB',6<<28,8+len(nd),0,255)+src+dst
frames.append(bytes.fromhex('3333ff000002')+ma+b'\x86\xdd'+hdr+bytes([58])+bytes(7)+nd[:2]+pack('!H',checksum)+nd[4:])
with (Path(__file__).resolve().parents[1]/'web'/'showcase.bin').open('wb') as f:
    f.write(pack('<IHHIIII',0xa1b2c3d4,2,4,0,0,65535,1))
    for i, data in enumerate(frames):
        f.write(pack('<IIII',1700000000,i*40000,len(data),len(data))+data)
