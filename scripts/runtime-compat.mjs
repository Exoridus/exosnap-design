// Some restricted Linux containers deny interface enumeration even for static
// builds. An empty result preserves host validation's fail-closed behavior.
// This never changes permissions, network routing, or a successful OS result.
import os from 'node:os';
import { syncBuiltinESMExports } from 'node:module';
const readInterfaces = os.networkInterfaces;
os.networkInterfaces = () => {
  try {
    return readInterfaces();
  } catch (error) {
    if (error?.info?.syscall === 'uv_interface_addresses' && error?.info?.errno === 1) return {};
    throw error;
  }
};
syncBuiltinESMExports();
