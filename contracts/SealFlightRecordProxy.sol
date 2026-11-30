// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract SealFlightRecordProxy{
    // Fixed "random" slots (EIP-1967) so proxy variables never collide with the implementation's
    bytes32 private constant IMPL_SLOT  = 0x360894a13ba1a3210667c828492db98dca3e2076cc3735a920a3ca505d382bbc;
    bytes32 private constant ADMIN_SLOT = 0xb53127684a568b3173ae13b9f8a6016e243e63b6e8ee1178d6a717850b5d6103;

    // @Note: EIP-1967 event, emitted when the implementation is set or changed
    event Upgraded(address indexed implementation);

    // @Param impl: implementation address
    constructor(address impl){
        _setImp(impl);
        _setAdmin(msg.sender);
    }

    function _setAdmin(address addr)private {
        assembly{
            sstore(ADMIN_SLOT, addr)
        }
    }
   
    // @Note: Used by the constructor and upgradeImp, so both get the same check and event
    function _setImp(address addr)private {
        require(addr.code.length > 0, "Not a contract");
        assembly{
            sstore(IMPL_SLOT, addr)
        }
        emit Upgraded(addr);
    }

    function _getImp()private view returns(address addr){
        assembly {
            addr := sload(IMPL_SLOT)
        }
    }
    
    function _getAdmin()private view returns(address addr){
        assembly {
            addr := sload(ADMIN_SLOT)
        }
    }

    fallback() external payable { _receiveImpCall();}
    receive() external payable {_receiveImpCall();}

    function _receiveImpCall() private{
        address impl = _getImp();
        assembly{
            calldatacopy(0,0,calldatasize())
            let ok := delegatecall(gas(), impl, 0, calldatasize(), 0, 0)
            returndatacopy(0, 0, returndatasize())
            switch ok
            case 0 { revert(0, returndatasize()) }
            default { return(0, returndatasize()) }
        }
    }

    // @Note: Used to point the proxy at a new implementation. Admin only.
    // @Param impl: new implementation address, must be a contract
    function upgradeImp(address impl) external {
        require(msg.sender == _getAdmin(), "Not a admin");
        _setImp(impl);
    }
}