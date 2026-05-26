import { useState } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { parseEther, formatEther } from "viem";
const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ABI = [
  { name: "createPool", type: "function", stateMutability: "nonpayable", inputs: [{ name: "poolName", type: "string" }, { name: "minStake", type: "uint256" }], outputs: [{ type: "uint256" }] },
  { name: "stake", type: "function", stateMutability: "payable", inputs: [{ name: "poolId", type: "uint256" }], outputs: [] },
  { name: "unstake", type: "function", stateMutability: "nonpayable", inputs: [{ name: "poolId", type: "uint256" }, { name: "amount", type: "uint256" }], outputs: [] },
  { name: "getPool", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ name: "creator", type: "address" }, { name: "poolName", type: "string" }, { name: "totalStaked", type: "uint256" }, { name: "minStake", type: "uint256" }, { name: "active", type: "bool" }, { name: "createdAt", type: "uint256" }] },
  { name: "totalPools", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
  { name: "getMyStake", type: "function", stateMutability: "view", inputs: [{ name: "poolId", type: "uint256" }], outputs: [{ type: "uint256" }] },
] as const;
const s: Record<string, React.CSSProperties> = {
  page: { minHeight: "100vh", background: "#080b14", color: "#e2e8f0", fontFamily: "Inter,sans-serif", padding: "24px" },
  header: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 32 },
  title: { fontSize: 24, fontWeight: 700, color: "#fb923c" },
  tabs: { display: "flex", gap: 8, marginBottom: 24 },
  tab: (a: boolean) => ({ padding: "8px 20px", borderRadius: 8, border: "none", cursor: "pointer", background: a ? "#fb923c" : "#1e2533", color: a ? "#000" : "#94a3b8", fontWeight: 600 }),
  card: { background: "#111827", borderRadius: 12, padding: 20, marginBottom: 16, border: "1px solid #1e2533" },
  label: { display: "block", fontSize: 13, color: "#94a3b8", marginBottom: 6 },
  input: { width: "100%", background: "#1e2533", border: "1px solid #374151", borderRadius: 8, padding: "10px 14px", color: "#e2e8f0", fontSize: 14, boxSizing: "border-box" as const, marginBottom: 14 },
  btn: { background: "#fb923c", color: "#000", border: "none", borderRadius: 8, padding: "10px 20px", fontWeight: 700, cursor: "pointer", fontSize: 14, marginRight: 8 },
};
function PoolCard({ id }: { id: bigint }) {
  const { data } = useReadContract({ address: ADDR, abi: ABI, functionName: "getPool", args: [id] });
  const { data: myStake } = useReadContract({ address: ADDR, abi: ABI, functionName: "getMyStake", args: [id] });
  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading } = useWaitForTransactionReceipt({ hash });
  const [stakeAmt, setStakeAmt] = useState("0.01");
  if (!data) return null;
  const [, poolName, totalStaked, minStake] = data as [string, string, bigint, bigint, boolean, bigint];
  return (
    <div style={s.card}>
      <div style={{ fontWeight: 700, marginBottom: 8 }}>💎 {poolName}</div>
      <div style={{ display: "flex", gap: 16, marginBottom: 10 }}>
        <div><div style={{ fontSize: 12, color: "#64748b" }}>Total Staked</div><div style={{ color: "#fb923c", fontWeight: 700 }}>{formatEther(totalStaked)} ETH</div></div>
        <div><div style={{ fontSize: 12, color: "#64748b" }}>Min Stake</div><div style={{ fontWeight: 700 }}>{formatEther(minStake)} ETH</div></div>
        <div><div style={{ fontSize: 12, color: "#64748b" }}>My Stake</div><div style={{ fontWeight: 700 }}>{formatEther(myStake ?? 0n)} ETH</div></div>
      </div>
      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
        <input type="number" style={{ ...s.input, marginBottom: 0, width: 120 }} value={stakeAmt} onChange={e => setStakeAmt(e.target.value)} step="0.001" />
        <button style={{ ...s.btn, opacity: isPending || isLoading ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "stake", args: [id], value: parseEther(stakeAmt || "0") })} disabled={isPending || isLoading}>Stake</button>
        {(myStake ?? 0n) > 0n && <button style={{ ...s.btn, background: "#1e2533", color: "#e2e8f0" }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "unstake", args: [id, myStake ?? 0n] })} disabled={isPending || isLoading}>Unstake All</button>}
      </div>
    </div>
  );
}
export default function App() {
  const { isConnected } = useAccount();
  const [tab, setTab] = useState<"browse" | "create">("browse");
  const [form, setForm] = useState({ name: "", minStake: "0.001" });
  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading: confirming } = useWaitForTransactionReceipt({ hash });
  const { data: total } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalPools" });
  const allIds = total ? Array.from({ length: Number(total) }, (_, i) => BigInt(i)) : [];
  return (
    <div style={s.page}>
      <div style={s.header}>
        <div><div style={s.title}>💎 LiquidStake</div><div style={{ fontSize: 13, color: "#64748b" }}>ETH staking pools • {total?.toString() ?? 0} pools</div></div>
        <ConnectButton />
      </div>
      {!isConnected ? <div style={{ textAlign: "center", padding: 60, color: "#64748b" }}>Connect wallet to stake</div> : (
        <>
          <div style={s.tabs}>
            <button style={s.tab(tab === "browse")} onClick={() => setTab("browse")}>Browse Pools</button>
            <button style={s.tab(tab === "create")} onClick={() => setTab("create")}>Create Pool</button>
          </div>
          {tab === "browse" && <div>{allIds.length ? allIds.map(id => <PoolCard key={id.toString()} id={id} />) : <div style={{ color: "#64748b", padding: 20 }}>No pools yet</div>}</div>}
          {tab === "create" && (
            <div style={s.card}>
              <div style={{ fontWeight: 700, marginBottom: 16 }}>Create Staking Pool</div>
              <label style={s.label}>Pool Name</label>
              <input style={s.input} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="My staking pool..." />
              <label style={s.label}>Min Stake (ETH)</label>
              <input type="number" style={s.input} value={form.minStake} onChange={e => setForm({ ...form, minStake: e.target.value })} step="0.001" />
              <button style={{ ...s.btn, opacity: isPending || confirming ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "createPool", args: [form.name, parseEther(form.minStake || "0")] })} disabled={isPending || confirming}>{isPending || confirming ? "Creating..." : "Create Pool 💎"}</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
