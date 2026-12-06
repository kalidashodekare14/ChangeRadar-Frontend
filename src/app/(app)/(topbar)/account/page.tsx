import { PageHeader } from "@/shared/PageHeader";
import { ProfileSettingsCard } from "@/features/auth/components/ProfileSettingsCard";
import { ChangePasswordCard } from "@/features/auth/components/ChangePasswordCard";
import { SessionsCard } from "@/features/auth/components/SessionsCard";

export default function AccountPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Account"
        description="Manage your profile, password, and active sessions."
      />
      <div className="grid gap-6">
        <ProfileSettingsCard />
        <ChangePasswordCard />
        <SessionsCard />
      </div>
    </div>
  );
}
