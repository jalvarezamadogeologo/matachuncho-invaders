"""Genera un .mid de prueba (formato 0, 480 ppq) con notas y running status."""
import struct
import sys

def vlq(n):
    out = [n & 0x7F]
    n >>= 7
    while n:
        out.append((n & 0x7F) | 0x80)
        n >>= 7
    return bytes(reversed(out))

track = bytearray()
track += vlq(0) + b"\xff\x51\x03" + struct.pack(">I", 500000)[1:]   # tempo 120 bpm
track += vlq(0)   + b"\x90\x3c\x64"      # C4 on
track += vlq(480) + b"\x80\x3c\x40"      # C4 off
track += vlq(0)   + b"\x90\x40\x64"      # E4 on
track += vlq(480) + b"\x80\x40\x40"      # E4 off
track += vlq(0)   + b"\x90\x43\x64"      # G4 on
track += vlq(960) + b"\x80\x43\x40"      # G4 off
track += vlq(0)   + b"\x90\x45\x64"      # F4 on
track += vlq(240) + b"\x45\x00"          # running status: F4 off (vel 0)
track += vlq(0)   + b"\xff\x2f\x00"      # fin de pista

data = b"MThd" + struct.pack(">IHHH", 6, 0, 1, 480)
data += b"MTrk" + struct.pack(">I", len(track)) + bytes(track)

out = sys.argv[1]
with open(out, "wb") as fh:
    fh.write(data)
print("escrito:", out, len(data), "bytes")
