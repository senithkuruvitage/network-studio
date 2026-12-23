"""Generate a local Ethernet/IPv4 trace using documentation addresses only."""
from struct import pack, unpack
from pathlib import Path
from random import Random
from socket import inet_aton as ip

rng = Random(38)
def check(data):
    data += bytes(len(data)%2)
    n = sum(unpack("!%dH"%(len(data)//2),data))
    while n>>16:
        n = (n&65535)+(n>>16)
    return 65535-n

def frame(i):
    proto, port = [(6,3389),(88,0),(89,0),(6,443),(17,53),(1,0),(6,22),(17,123),(6,80),(6,179),(17,443)][i%11 if i<11 else rng.choice([0,0,1,2,3,3,3,4,4,5,6,7,8,9,10])]
    a=ip('192.0.2.'+str(1+i%6))
    b=ip({88:'224.0.0.10',89:'224.0.0.5'}.get(proto,'198.51.100.'+str(1+i%4)))
    if proto==89:
        d=pack('!BBH4sIHH8s4sHBBI8s',2,1,44,a,0,0,0,bytes(8),ip('255.255.255.0'),10,2,1,40,bytes(8))
    elif proto==88:
        d=pack('!BBHIIIHHHH6B H',2,5,0,0,0,0,0,100,1,12,1,0,1,0,0,0,15)
    elif proto==1:
        d=pack('!BBHHH',8,0,0,17,i)+bytes(32)
    elif proto==6:
        d=pack('!HHIIBBHHH',51000+i,port,1000+i,0,80,2,32768,0,0)
    else:
        body=bytes.fromhex('c001010000010000000000000464656d6f076578616d706c650000010001') if port==53 else bytes(rng.randint(40,220))
        d=pack('!HHHH',52000+i,port,len(body)+8,0)+body
    off={6:16,17:6,89:12}.get(proto,2)
    prefix=a+b+pack('!BBH',0,proto,len(d)) if proto in (6,17) else b''
    d=d[:off]+pack('!H',check(prefix+d))+d[off+2:]
    hdr=pack('!BBHHHBBH4s4s',69,0,len(d)+20,i,0,1 if proto in (88,89) else 64,proto,0,a,b)
    dst=b'\x01\x00\x5e'+b[1:] if b[0]==224 else bytes.fromhex('020000000002')
    return dst+bytes.fromhex('0200000000010800')+hdr[:10]+pack('!H',check(hdr))+hdr[12:]+d

with (Path(__file__).resolve().parents[1]/'web'/'sample.bin').open('wb') as f:
    f.write(pack('<IHHIIII',0xa1b2c3d4,2,4,0,0,65535,1))
    t=0
    for i in range(184):
        d=frame(i)
        t+=rng.randrange(3000,130000)
        f.write(pack('<IIII',1700000000+t//1000000,t%1000000,len(d),len(d))+d)
