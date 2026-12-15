"use client";
import React from "react";

export default function PageIntro() {
  return (
    <div className="w-full">
      <div className="text-red-700 my-2">
        此網頁為粉絲自行製作，僅供參考，不保證完全正確，一切皆以官方為準。
      </div>
      <div className="text-subText my-2">
        相關參考連結：
        <a
          href="https://manyougravity.com/events/ufotable-webshop-popup-2026"
          target="blank"
          className="underline underline-offset-2"
        >
          ufotableWEBSHOP POP-UP展 2026 官網
        </a>
        、
        <a
          href="https://webshop.ufotable.co.jp/products"
          target="blank"
          className="underline underline-offset-2"
        >
          ufotableWEBSHOP
        </a>
        、
        <a
          href="https://webshop-global.ufotable.co.jp/"
          target="blank"
          className="underline underline-offset-2"
        >
          ufotableWEBSHOP-Global - ufotable Official Store
        </a>
        、
        <a
          href="https://x.com/ufotablecinema"
          target="blank"
          className="underline underline-offset-2"
        >
          @ufotablecinema
        </a>
        ，<span className="font-bold"></span>
      </div>
      <div className="text-subText my-2">
        此網站之櫃位擺設僅供參考，一切皆以現場為主。
        業餘時間抽空製作，若官方玩大風吹到連櫃子位置都改變了（？）或有任何錯誤、不完整、可改善之處之可至
        <a
          href="https://www.threads.com/share/HnNel8tj5"
          // "https://www.threads.com/@miyu_murmur/post/DP4cS8JEtRv?xmt=AQF0dmE_ElHHq5yLcRjLZ_tw8qtqMTBRGLlrSqjLgN_9TQ"
          target="blank"
          className="underline underline-offset-2"
        >
          此篇脆文（對是去年的沒錯XD）
        </a>
        下方留言回報，心有餘力時會盡量修改，請勿過度催促、惡意謾罵，謝謝大家！祝大家抽票/排隊順利、逛展愉快！
        <br />
        最後更新時間：2026/12/16 01:00
      </div>
    </div>
  );
}
