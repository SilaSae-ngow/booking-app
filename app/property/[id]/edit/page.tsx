import { Suspense } from "react";
import EditProperty from "@/components/edit-property";

async function EditContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <EditProperty id={id} />;
}

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p className="p-6">กำลังโหลด...</p>}>
      <EditContent params={params} />
    </Suspense>
  );
}
