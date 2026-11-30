import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

// Deploys the SealFlightRecord implementation behind the EIP-1967 proxy and
// initializes it through the proxy, so storage (Owner, Initialized, records)
// lives in the proxy and the deployer becomes Owner.
export default buildModule("SealFlightRecordModule", (m) => {
  const implementation = m.contract("SealFlightRecordImpl");

  const proxy = m.contract("SealFlightRecordProxy", [implementation]);

  // Talk to the proxy using the implementation's ABI.
  const sealFlightRecord = m.contractAt("SealFlightRecordImpl", proxy, {
    id: "SealFlightRecord",
  });

  m.call(sealFlightRecord, "Initialize", []);

  return { implementation, proxy, sealFlightRecord };
});
