import { network } from "hardhat";
import SealFlightRecordModule from "../ignition/modules/SealFlightRecord.js";

const { ethers, ignition } = await network.create({
  network: "hardhatOp",
  chainType: "op",
});

console.log("Deploying SealFlightRecord on the OP chain type");

const { proxy, sealFlightRecord } = await ignition.deploy(SealFlightRecordModule);
console.log("Proxy deployed at", await proxy.getAddress());
console.log("Version:", await sealFlightRecord.getVersion());
console.log("Admin:", await sealFlightRecord.Admin());

const record = {
  PilotId: "RP-IND-000123",
  DroneUID: "UIN-IND-AB12CD34",
  FlightId: "FLT-20261126-0001",
  TakeoffTimeStamp: "2026-11-26T09:15:32Z",
  LandingTimeStamp: "2026-11-26T09:32:48Z",
  flightPurpose: 0n, // AGRICULTURAL_SURVEY
  FlightLogCID: ethers.id("flight-log"),
  MaintenanceCID: ethers.id("maintenance-log"),
  MaintenanceImageCID: ethers.id("maintenance-image"),
};

console.log("Sending L2 transaction: StoreFlightRecord for", record.PilotId);
const tx = await sealFlightRecord.StoreFlightRecord(record);
const receipt = await tx.wait();
console.log("Stored in block", receipt.blockNumber, "- gas used", receipt.gasUsed);

const records = await sealFlightRecord.ReadFlightRecords(record.PilotId);
console.log("Pilot", record.PilotId, "has", records.length, "record(s)");
console.log("Latest flight:", records[records.length - 1].FlightId);
