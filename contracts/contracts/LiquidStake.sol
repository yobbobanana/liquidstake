// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;
contract LiquidStake {
    struct Pool { address creator; string name; uint256 totalStaked; uint256 minStake; bool active; uint256 createdAt; }
    Pool[] public pools;
    mapping(uint256 => mapping(address => uint256)) public stakes;
    mapping(address => uint256[]) private myPools;
    event PoolCreated(uint256 indexed id, address indexed creator, string name);
    event Staked(uint256 indexed poolId, address indexed staker, uint256 amount);
    event Unstaked(uint256 indexed poolId, address indexed staker, uint256 amount);
    function createPool(string calldata poolName, uint256 minStake) external returns (uint256 id) {
        id = pools.length;
        pools.push(Pool(msg.sender, poolName, 0, minStake, true, block.timestamp));
        myPools[msg.sender].push(id);
        emit PoolCreated(id, msg.sender, poolName);
    }
    function stake(uint256 poolId) external payable {
        Pool storage p = pools[poolId];
        require(p.active && msg.value >= p.minStake, "Invalid");
        stakes[poolId][msg.sender] += msg.value;
        p.totalStaked += msg.value;
        emit Staked(poolId, msg.sender, msg.value);
    }
    function unstake(uint256 poolId, uint256 amount) external {
        require(stakes[poolId][msg.sender] >= amount, "Insufficient");
        stakes[poolId][msg.sender] -= amount;
        pools[poolId].totalStaked -= amount;
        payable(msg.sender).transfer(amount);
        emit Unstaked(poolId, msg.sender, amount);
    }
    function getPool(uint256 id) external view returns (address creator, string memory poolName, uint256 totalStaked, uint256 minStake, bool active, uint256 createdAt) {
        Pool storage p = pools[id];
        return (p.creator, p.name, p.totalStaked, p.minStake, p.active, p.createdAt);
    }
    function totalPools() external view returns (uint256) { return pools.length; }
    function getMyStake(uint256 poolId) external view returns (uint256) { return stakes[poolId][msg.sender]; }
    function getMyPools() external view returns (uint256[] memory) { return myPools[msg.sender]; }
}
