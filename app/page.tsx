import { Suspense } from "react";
import UserMenu from "@/components/user-menu";
import PropertyList from "@/components/property-list";

export default function Home() {
  return (
    <>
      <UserMenu />
      <Suspense fallback={<p className="p-6">กำลังโหลดที่พัก...</p>}>
        <PropertyList />
      </Suspense>
    </>
  );
}