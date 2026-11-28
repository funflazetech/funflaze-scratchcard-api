import { PageHeader } from "@/components/ui";
import { VideoList } from "./video-list";

export default function ProductVideosPage() {
  return (
    <>
      <PageHeader
        title="Video playlist"
        subtitle="Synced from the “Website Products” playlist on the FunFlaze YouTube channel. Shown to customers after the reward."
      />
      <VideoList />
    </>
  );
}
