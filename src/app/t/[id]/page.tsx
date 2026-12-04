import SharedTable from "@/components/SharedTable";

export default async function SharedPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <SharedTable id={id} />;
}
