import { prisma } from "@/prisma/prisma-client";
import { ProfileForm } from "@/shared/components/shared";
import { getUserSession } from "@/shared/lib/get-user-session";
import { redirect } from "next/navigation";

export default async function ProfilePage() {
  const session = await getUserSession();

  if (!session || !Number(session?.id)) {
    return redirect("/not-auth");
  }

  const user = await prisma.user.findFirst({
    select: { id: true, email: true, fullName: true },
    where: {
      id: Number(session.id),
    },
  });

  if (!user) {
    return redirect("/not-auth");
  }

  return <ProfileForm data={user} />;
}
