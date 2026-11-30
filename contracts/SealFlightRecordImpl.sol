// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract SealFlightRecordImpl{
    
    address public Owner;
    bool public Initialized; 
    uint256 public constant MAX_READ_REPORT = 10;
    
    // @Note: Flight Purpose
    // Member 1: AGRICULTURAL_SURVEY
    // Member 2: TRAINING
    // Member 3: MAPPING
    // Member 4: INSPECTION
    // Member 5: SURVEILLANCE
    // Member 6: DELIVERY
    enum FlightPurpose {AGRICULTURAL_SURVEY, TRAINING, MAPPING, INSPECTION, SURVEILLANCE, DELIVERY}
    
    // @Note: Flight Record Format
    // Member 1: Pilot Id = RP-IND-000123
    // Member 2: Drone UId = UIN-IND-AB12CD34
    // Member 3: Flight Id =  FLT-20261126-0001
    // Member 4: Takeoff Timestamp = 2026-11-26T09:15:32Z (ISO 8601 UTC timestamp)
    // Member 5: Landing Timestamp = 2026-11-26T09:32:48Z (ISO 8601 UTC timestamp)
    // Member 6: Flight Purpose = AGRICULTURAL_SURVEY, TRAINING, MAPPING, INSPECTION, SURVEILLANCE, DELIVERY.
    // Member 7: Flight Log CID = bafybeihdwdcef…
    // Member 8: Maintenance Log CID = bafybeihdwdcef…
    // Member 9: Maintenance Image CID = bafybeihdwdcef…
    struct FlightRecord {
        string PilotId;
        string DroneUID;
        string FlightId;
        string TakeoffTimeStamp;
        string LandingTimeStamp;
        FlightPurpose flightPurpose;
        bytes32 FlightLogCID;
        bytes32 MaintenanceCID;
        bytes32 MaintenanceImageCID;
    }

    event AppendedFlightRecord(
        string indexed PilotId, 
        string indexed DroneUID, 
        string FlightId,
        string TakeoffTimeStamp,
        string LandingTimeStamp,
        FlightPurpose flightPurpose,
        bytes32 FlightLogCID,
        bytes32 MaintenanceCID,
        bytes32 MaintenanceImageCID);

    mapping(string PilotId => FlightRecord[]) internal flightRec;

    modifier notInitialized(){
        require(!Initialized, "Initialized");
        _;
    }  

    // @Note: Used to set Owner and Initialized state 
    function Initialize()external notInitialized{
        Initialized = true;
        Owner = msg.sender;
    }

    // @Note: Used to store flightRecord
    // @Return: Return implementation version 
    function getVersion() external pure returns(string memory){
        return "SealFlightRecord v1";
    }

    // @Note: Used to store flightRecord
    // @Param: Flight data's(Pilot Id, Drone UID, Flight Id, Takeoff Timestamp, Landing Timestamp, Flight Purpose, Flight Log CID, Maintenance Log CID, Maintenance Image CID)
    function StoreFlightRecord(FlightRecord calldata _flightRecord) external returns(bool result){        
        FlightRecord[] storage fltRcd = flightRec[_flightRecord.PilotId];
        fltRcd.push(_flightRecord);

        emit AppendedFlightRecord(
            flightRec[_flightRecord.PilotId][fltRcd.length - 1].PilotId, 
            flightRec[_flightRecord.PilotId][fltRcd.length - 1].DroneUID,
            flightRec[_flightRecord.PilotId][fltRcd.length - 1].FlightId,
            flightRec[_flightRecord.PilotId][fltRcd.length - 1].TakeoffTimeStamp,
            flightRec[_flightRecord.PilotId][fltRcd.length - 1].LandingTimeStamp,
            flightRec[_flightRecord.PilotId][fltRcd.length - 1].flightPurpose,
            flightRec[_flightRecord.PilotId][fltRcd.length - 1].FlightLogCID,
            flightRec[_flightRecord.PilotId][fltRcd.length - 1].MaintenanceCID,
            flightRec[_flightRecord.PilotId][fltRcd.length - 1].MaintenanceImageCID
        );
        return true;
    }

    // @Note: Used to read flightRecord
    // @Return: 10 Flight Records of the pilot
    function ReadFlightRecords(string memory _pilotId) external view returns(FlightRecord[] memory _flightRecord){
        require(flightRec[_pilotId].length < MAX_READ_REPORT, "Read records exceeds 10");
        return  flightRec[_pilotId];
    }

    // @Note: Used to read flightRecord
    // @Return: Specific Flight Record of the pilot
    function ReadFlightRecord(string memory _pilotId, uint256 _index) external view returns(FlightRecord memory _flightRecord){
        return  flightRec[_pilotId][_index];
    }


}