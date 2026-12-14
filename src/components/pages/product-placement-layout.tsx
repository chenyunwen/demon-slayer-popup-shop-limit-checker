import BoothFloorPlan from "../booth-floor-plan";
import PageIntro from "../page-intro-2026";

export default function ProductPlacementLayout() {
  return (
    <div className="p-6 max-w-5xl mx-auto">
      <h1 className="text-2xl font-semibold">鬼滅百景｜商品擺放位置圖</h1>
      <PageIntro />
      <BoothFloorPlan />
    </div>
  );
}
