import { redirect } from "next/navigation";
import { cookies } from "next/headers";

export default async function HomePage() {
  const cookieStore = await cookies();
  const sesiCookie = cookieStore.get("sal_sesi");

  if (sesiCookie?.value) {
    redirect("/beranda");
  }

  redirect("/masuk");
}
