import { expect } from "chai";
import { network } from "hardhat";
import SealFlightRecordModule from "../ignition/modules/SealFlightRecord.js";

const { ethers, ignition, networkHelpers } = await network.create();

const IMPL_SLOT =
  "0x360894a13ba1a3210667c828492db98dca3e2076cc3735a920a3ca505d382bbc";
const ADMIN_SLOT =
  "0xb53127684a568b3173ae13b9f8a6016e243e63b6e8ee1178d6a717850b5d6103";

const FlightPurpose = {
  AGRICULTURAL_SURVEY: 0n,
  TRAINING: 1n,
  MAPPING: 2n,
  INSPECTION: 3n,
  SURVEILLANCE: 4n,
  DELIVERY: 5n,
};

function makeRecord(overrides = {}) {
  return {
    PilotId: "RP-IND-000123",
    DroneUID: "UIN-IND-AB12CD34",
    FlightId: "FLT-20261126-0001",
    TakeoffTimeStamp: "2026-11-26T09:15:32Z",
    LandingTimeStamp: "2026-11-26T09:32:48Z",
    flightPurpose: FlightPurpose.AGRICULTURAL_SURVEY,
    FlightLogCID: ethers.id("flight-log"),
    MaintenanceCID: ethers.id("maintenance-log"),
    MaintenanceImageCID: ethers.id("maintenance-image"),
    ...overrides,
  };
}

// Convert an ethers Result (struct) into a plain object for deep equality.
function toPlain(r) {
  return {
    PilotId: r.PilotId,
    DroneUID: r.DroneUID,
    FlightId: r.FlightId,
    TakeoffTimeStamp: r.TakeoffTimeStamp,
    LandingTimeStamp: r.LandingTimeStamp,
    flightPurpose: r.flightPurpose,
    FlightLogCID: r.FlightLogCID,
    MaintenanceCID: r.MaintenanceCID,
    MaintenanceImageCID: r.MaintenanceImageCID,
  };
}

async function readAddressSlot(contract, slot) {
  const raw = await ethers.provider.getStorage(await contract.getAddress(), slot);
  return ethers.getAddress(ethers.dataSlice(raw, 12));
}

async function deploySealFlightRecord() {
  const [deployer, other] = await ethers.getSigners();
  const { implementation, proxy, sealFlightRecord } =
    await ignition.deploy(SealFlightRecordModule);
  return { implementation, proxy, sealFlightRecord, deployer, other };
}

describe("SealFlightRecord (proxy + implementation)", function () {
  describe("Deployment", function () {
    it("stores the implementation in the EIP-1967 implementation slot", async function () {
      const { implementation, proxy } =
        await networkHelpers.loadFixture(deploySealFlightRecord);
      expect(await readAddressSlot(proxy, IMPL_SLOT)).to.equal(
        await implementation.getAddress(),
      );
    });

    it("stores the deployer in the EIP-1967 admin slot", async function () {
      const { proxy, deployer } =
        await networkHelpers.loadFixture(deploySealFlightRecord);
      expect(await readAddressSlot(proxy, ADMIN_SLOT)).to.equal(deployer.address);
    });

    it("is initialized through the proxy with the deployer as Owner", async function () {
      const { sealFlightRecord, deployer } =
        await networkHelpers.loadFixture(deploySealFlightRecord);
      expect(await sealFlightRecord.Initialized()).to.equal(true);
      expect(await sealFlightRecord.Owner()).to.equal(deployer.address);
    });

    it("keeps state in the proxy, not in the implementation", async function () {
      const { implementation } =
        await networkHelpers.loadFixture(deploySealFlightRecord);
      expect(await implementation.Initialized()).to.equal(false);
      expect(await implementation.Owner()).to.equal(ethers.ZeroAddress);
    });

    it("cannot be initialized twice", async function () {
      const { sealFlightRecord, other } =
        await networkHelpers.loadFixture(deploySealFlightRecord);
      await expect(
        sealFlightRecord.connect(other).Initialize(),
      ).to.be.revertedWith("Initialized");
    });

    it("forwards view calls to the implementation", async function () {
      const { sealFlightRecord } =
        await networkHelpers.loadFixture(deploySealFlightRecord);
      expect(await sealFlightRecord.getVersion()).to.equal("SealFlightRecord v1");
      expect(await sealFlightRecord.MAX_READ_REPORT()).to.equal(10n);
    });
  });

  describe("StoreFlightRecord", function () {
    it("emits AppendedFlightRecord with the record data", async function () {
      const { sealFlightRecord } =
        await networkHelpers.loadFixture(deploySealFlightRecord);
      const record = makeRecord();

      await expect(sealFlightRecord.StoreFlightRecord(record))
        .to.emit(sealFlightRecord, "AppendedFlightRecord")
        .withArgs(
          record.PilotId,
          record.DroneUID,
          record.FlightId,
          record.TakeoffTimeStamp,
          record.LandingTimeStamp,
          record.flightPurpose,
          record.FlightLogCID,
          record.MaintenanceCID,
          record.MaintenanceImageCID,
        );
    });

    it("stores the record so it can be read back by index", async function () {
      const { sealFlightRecord } =
        await networkHelpers.loadFixture(deploySealFlightRecord);
      const record = makeRecord();
      await sealFlightRecord.StoreFlightRecord(record);

      const stored = await sealFlightRecord.ReadFlightRecord(record.PilotId, 0);
      expect(toPlain(stored)).to.deep.equal(record);
    });

    it("appends multiple records per pilot in order", async function () {
      const { sealFlightRecord } =
        await networkHelpers.loadFixture(deploySealFlightRecord);
      const first = makeRecord();
      const second = makeRecord({
        FlightId: "FLT-20261126-0002",
        flightPurpose: FlightPurpose.INSPECTION,
      });
      await sealFlightRecord.StoreFlightRecord(first);
      await sealFlightRecord.StoreFlightRecord(second);

      const all = await sealFlightRecord.ReadFlightRecords(first.PilotId);
      expect(all.map(toPlain)).to.deep.equal([first, second]);
    });

    it("keeps records of different pilots separate", async function () {
      const { sealFlightRecord } =
        await networkHelpers.loadFixture(deploySealFlightRecord);
      const a = makeRecord();
      const b = makeRecord({ PilotId: "RP-IND-000999" });
      await sealFlightRecord.StoreFlightRecord(a);
      await sealFlightRecord.StoreFlightRecord(b);

      expect(
        (await sealFlightRecord.ReadFlightRecords(a.PilotId)).map(toPlain),
      ).to.deep.equal([a]);
      expect(
        (await sealFlightRecord.ReadFlightRecords(b.PilotId)).map(toPlain),
      ).to.deep.equal([b]);
    });
  });

  describe("Reading", function () {
    it("returns an empty list for an unknown pilot", async function () {
      const { sealFlightRecord } =
        await networkHelpers.loadFixture(deploySealFlightRecord);
      expect(await sealFlightRecord.ReadFlightRecords("RP-IND-NONE")).to.have.length(0);
    });

    it("reverts when reading an out-of-range index", async function () {
      const { sealFlightRecord } =
        await networkHelpers.loadFixture(deploySealFlightRecord);
      await expect(
        sealFlightRecord.ReadFlightRecord("RP-IND-000123", 0),
      ).to.be.revertedWithPanic(0x32);
    });
  });
});
