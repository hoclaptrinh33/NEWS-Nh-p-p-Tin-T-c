import { redirect } from "next/navigation";

type CmsLegacyEditorPageProps = {
  params: Promise<{ id: string }>;
};

export default async function CmsLegacyEditorPage({ params }: CmsLegacyEditorPageProps) {
  const { id } = await params;
  redirect(`/cms/articles/${id}/edit`);
}