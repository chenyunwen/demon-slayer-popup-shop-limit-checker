import BoothFloorPlan from "../booth-floor-plan";
import PageIntro from "../page-intro-2026";

export default function ProductPlacementLayout() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-5 sm:p-6">
      <h1 className="text-2xl font-semibold">
        2026 鬼滅之刃展｜商品擺放位置圖
      </h1>
      <PageIntro />
      <BoothFloorPlan />
    </div>
  );
}
