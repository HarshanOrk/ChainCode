import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

export default buildModule("SealFlightRecordModule", (m) => {
  const implementation = m.contract("SealFlightRecordImpl");

  const proxy = m.contract("SealFlightRecordProxy", [implementation]);

  // Talk to the proxy using the implementation's ABI.
  const sealFlightRecord = m.contractAt("SealFlightRecordImpl", proxy, {
    id: "SealFlightRecord",
  });

  return { implementation, proxy, sealFlightRecord };
});
