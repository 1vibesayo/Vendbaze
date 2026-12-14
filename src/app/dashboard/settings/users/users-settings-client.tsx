"use client";

import { useState, useTransition } from "react";
import { MailPlus, ShieldCheck, Trash2, Users, X } from "lucide-react";
import { inviteStoreUser, removeStoreUser, updateStoreUserRole, type StaffRole } from "./actions";
import { SettingsCard, SettingsHeader, SettingsNotice, SettingsSelect } from "../_components/settings-ui";

export type StoreMember = { id: string; email: string; role: StaffRole; status: "invited" | "active"; created_at: string };
const roleOptions = [
  { value: "admin", label: "Admin" },
  { value: "manager", label: "Manager" },
  { value: "staff", label: "Staff" },
];

const roleDescriptions: Record<StaffRole, string> = {
  admin: "Full store management access",
  manager: "Manage products, orders and analytics",
  staff: "Manage and process orders",
};

export default function UsersSettingsClient({ storeId, storeName, members: initialMembers }: { storeId: string; storeName: string; members: StoreMember[] }) {
  const [members, setMembers] = useState(initialMembers);
  const [showInvite, setShowInvite] = useState(false);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<StaffRole>("manager");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState(false);
  const [pending, startTransition] = useTransition();
  function invite() {
    setNotice(""); setError(false);
    startTransition(async () => {
      const result = await inviteStoreUser({ storeId, email, role });
      setNotice(result.message); setError(!result.success);
      if (result.success) { setEmail(""); setShowInvite(false); window.location.reload(); }
    });
  }
  function changeRole(member: StoreMember, nextRole: string) {
    const validRole = nextRole as StaffRole;
    startTransition(async () => {
      const result = await updateStoreUserRole({ storeId, memberId: member.id, role: validRole });
      setNotice(result.message); setError(!result.success);
      if (result.success) setMembers((current) => current.map((item) => item.id === member.id ? { ...item, role: validRole } : item));
    });
  }
  function remove(member: StoreMember) {
    if (!window.confirm(`Remove ${member.email} from ${storeName}?`)) return;
    startTransition(async () => {
      const result = await removeStoreUser({ storeId, memberId: member.id });
      setNotice(result.message); setError(!result.success);
      if (result.success) setMembers((current) => current.filter((item) => item.id !== member.id));
    });
  }
  return (
    <div className="mx-auto w-full max-w-[900px]">
      <SettingsHeader title="Users" description={`Invite people to collaborate on ${storeName} and assign an access role.`} />
      <SettingsNotice message={notice} error={error} />
      <div className="space-y-5">
        <SettingsCard title="Store access" description="Only invite people you trust to work with your store." action={<button type="button" onClick={() => setShowInvite(true)} className="inline-flex h-[36px] items-center gap-2 rounded-lg bg-[#f75221] px-3.5 text-[12px] font-semibold text-white hover:bg-[#e84618]"><MailPlus size={15} />Invite user</button>}>
          <div className="mb-4 flex flex-wrap gap-3">
            <div className="flex items-center gap-2 rounded-lg bg-[#f8f8f8] px-3 py-2 text-[12px] text-[#666666]"><Users size={15} />{members.length} invited user{members.length === 1 ? "" : "s"}</div>
            <div className="flex items-center gap-2 rounded-lg bg-[#f8f8f8] px-3 py-2 text-[12px] text-[#666666]"><ShieldCheck size={15} />You remain the store owner</div>
          </div>
          {members.length ? <div className="overflow-x-auto"><table className="w-full min-w-[620px] text-left"><thead><tr className="border-b border-[#eeeeee] text-[12px] font-medium text-[#888888]"><th className="pb-3 pr-4">User</th><th className="pb-3 pr-4">Role</th><th className="pb-3 pr-4">Status</th><th className="pb-3 text-right"> </th></tr></thead><tbody>{members.map((member) => <tr key={member.id} className="border-b border-[#f0f0f0] last:border-0"><td className="py-3 pr-4"><p className="text-[12px] font-medium text-[#333333]">{member.email}</p><p className="mt-0.5 text-[12px] text-[#999999]">Added {new Date(member.created_at).toLocaleDateString()}</p></td><td className="w-[190px] py-3 pr-4"><SettingsSelect value={member.role} options={roleOptions} onChange={(value) => changeRole(member, value)} /></td><td className="py-3 pr-4"><span className={`inline-flex rounded-full px-2.5 py-1 text-[12px] font-medium ${member.status === "active" ? "bg-[#eaf8ef] text-[#28764b]" : "bg-[#fff6e8] text-[#96621b]"}`}>{member.status === "active" ? "Active" : "Invitation sent"}</span></td><td className="py-3 text-right"><button type="button" onClick={() => remove(member)} aria-label={`Remove ${member.email}`} className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#999999] transition hover:bg-[#fff1f1] hover:text-[#c43d3d]"><Trash2 size={15} /></button></td></tr>)}</tbody></table></div> : <div className="flex flex-col items-center py-10 text-center"><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#f7f7f7] text-[#888888]"><Users size={20} /></span><p className="mt-3 text-[12px] font-semibold text-[#333333]">No additional users yet</p><p className="mt-1 max-w-[300px] text-[12px] leading-5 text-[#888888]">Invite a teammate to help manage your store.</p></div>}
        </SettingsCard>
        <SettingsCard title="Access roles" description="Roles determine the level of access assigned when inviting a teammate.">
          <div className="grid gap-3 sm:grid-cols-3">{roleOptions.map((item) => <div key={item.value} className="rounded-lg border border-[#eeeeee] p-3"><p className="text-[12px] font-semibold text-[#333333]">{item.label}</p><p className="mt-1 text-[12px] leading-5 text-[#888888]">{roleDescriptions[item.value as StaffRole]}</p></div>)}</div>
        </SettingsCard>
      </div>
      {showInvite && <div className="fixed inset-0 z-[100] flex justify-end bg-black/35" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowInvite(false); }}><section className="flex h-full w-full max-w-[440px] flex-col bg-white shadow-2xl"><header className="flex h-[64px] items-center justify-between border-b border-[#eeeeee] px-5"><div><h2 className="text-[15px] font-semibold text-[#222222]">Invite a user</h2><p className="mt-0.5 text-[12px] text-[#888888]">Give someone access to {storeName}</p></div><button type="button" onClick={() => setShowInvite(false)} className="flex h-8 w-8 items-center justify-center rounded-lg text-[#777777] hover:bg-[#f5f5f5]"><X size={18} /></button></header><div className="flex-1 space-y-4 p-5"><label className="block"><span className="mb-1.5 block text-[12px] font-medium text-[#444444]">Email address</span><input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="teammate@example.com" className="h-[38px] w-full rounded-lg border border-[#dedede] px-3 text-[12px] outline-none focus:border-[#f75221]" /></label><label className="block"><span className="mb-1.5 block text-[12px] font-medium text-[#444444]">Access role</span><SettingsSelect value={role} options={roleOptions} onChange={(value) => setRole(value as StaffRole)} /></label><div className="rounded-lg bg-[#fff8f4] p-3 text-[12px] leading-5 text-[#80523f]">An invitation email will be sent to this address. The person must accept the invitation to finish joining Vendbaze.</div></div><footer className="flex gap-2 border-t border-[#eeeeee] p-5"><button type="button" onClick={() => setShowInvite(false)} className="h-[38px] flex-1 rounded-lg border border-[#dedede] text-[12px] font-medium text-[#555555]">Cancel</button><button type="button" onClick={invite} disabled={pending || !email.trim()} className="h-[38px] flex-1 rounded-lg bg-[#f75221] text-[12px] font-semibold text-white hover:bg-[#e84618] disabled:opacity-60">{pending ? "Sending..." : "Send invitation"}</button></footer></section></div>}
    </div>
  );
}
