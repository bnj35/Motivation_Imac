import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ScrollSmoother } from "gsap/ScrollSmoother";
import { SplitText } from "gsap/all";
import { ScrambleTextPlugin } from "gsap/ScrambleTextPlugin";


export default class scroll {
  constructor() {
    gsap.registerPlugin(ScrollTrigger, ScrollSmoother, SplitText, ScrambleTextPlugin);

    document.addEventListener("DOMContentLoaded", () => {
      this.initTimelineScroll();
      this.initMotivationScroll();
      this.initTimelineTextScroll(".timelineSectionHeader");
    });

    // Recompute again after window.load to account for images/fonts that affect measurements
    window.addEventListener("load", () => {
      try {
        this.initTimelineScroll();
        ScrollTrigger.refresh();
      } catch (e) {}
    });

    // Debounced resize -> recompute
    let resizeTO;
    window.addEventListener("resize", () => {
      clearTimeout(resizeTO);
      resizeTO = setTimeout(() => {
        try {
          this.initTimelineScroll();
          ScrollTrigger.refresh();
        } catch (e) {}
      }, 150);
    });
  }

  initTimelineScroll() {
    const timeline = document.querySelector("#timeline");
    const timelineItems = document.querySelectorAll(".timeline-item");
    const progressBar = document.querySelector(".timeline-progress-bar");
    const timelineContainer = document.querySelector(".timeline-container");

    if (!timeline || timelineItems.length === 0) return;
    // We'll compute side padding so first and last items can be centered
    const computeAndInit = () => {
  // reset any inline transforms/padding
  timeline.style.paddingLeft = "0px";
  timeline.style.paddingRight = "0px";
  timeline.style.marginLeft = "";
      const prevSection = document.querySelector('#timelineSection');
      if (prevSection) {
        prevSection.style.zIndex = '';
        prevSection.style.minHeight = '';
      }

  const containerW = timelineContainer.offsetWidth;
  const firstItem = timelineItems[0];
  const lastItem = timelineItems[timelineItems.length - 1];

  // measure item full space (width + right margin)
  const computed = window.getComputedStyle(firstItem);
  const itemWidth = firstItem.offsetWidth;
  const marginRight = parseFloat(computed.marginRight) || 0;
  const itemFull = itemWidth + marginRight;

  // side padding needed to center an item: half container minus half item
  let sidePadding = (containerW / 2) - (itemWidth / 2);

  // clamp sidePadding so it isn't negative on very small screens
  sidePadding = Math.max(12, sidePadding);

  // apply padding on timeline so first and last can center
  timeline.style.paddingLeft = `${sidePadding}px`;
  timeline.style.paddingRight = `${sidePadding}px`;

      // recompute widths now that padding applied
      const timelineWidth = timeline.scrollWidth;

      // compute exact start/end translateX so first and last item centers align with container center
      const containerCenter = containerW / 2;
      const firstCenter = firstItem.offsetLeft + firstItem.offsetWidth / 2;
      const lastCenter = lastItem.offsetLeft + lastItem.offsetWidth / 2;

  const translateStart = containerCenter - firstCenter; // typically negative if first is right of center
  const translateEnd = containerCenter - lastCenter;

  // The full horizontal overflow distance of the timeline (how much content extends beyond the viewport)
  const horizontalOverflow = Math.max(0, timeline.scrollWidth - containerW);

  // The scrollDistance we map vertical scroll to should be at least the horizontal overflow
  // but also respect the computed translation difference between start/end
  const scrollDistance = Math.max(Math.abs(translateEnd - translateStart), horizontalOverflow);

      // Ensure the timeline section is tall enough so the pinned animation can complete
      const timelineSection = document.querySelector('#timelineSection');
      if (timelineSection) {
        // give a bit of buffer: full scrollDistance plus one viewport height
        // using horizontalOverflow makes sure we allocate enough vertical space so the timeline
        // can fully translate without the next section starting too early and overlapping.
        timelineSection.style.minHeight = `${scrollDistance + window.innerHeight + 200}px`;
        // keep on top while pinned
        timelineSection.style.zIndex = 50;
        // clear any previous bottom padding we may have added during an earlier onLeave
        timelineSection.style.paddingBottom = "";
      }

  // initial hide
  gsap.set(timelineItems, { opacity: 0, y: 50, scale: 0.9 });
  // set initial timeline position so first card is centered
  gsap.set(timeline, { x: translateStart });

      // kill previous ScrollTriggers for this section to avoid duplicates
      ScrollTrigger.getAll().forEach((st) => {
        if (st.trigger && st.trigger.id === "timelineSection") st.kill();
      });

      // build timeline animation
      const tl = gsap.timeline({
        defaults: { ease: "none" },
      });

      tl.to(timeline, {
        x: translateEnd,
        ease: "none",
        duration: 1,
        onStart: () => ScrollTrigger.refresh(),
      });

      ScrollTrigger.create({
        animation: tl,
        trigger: "#timelineSection",
        start: "top top",
        // end must match how much vertical scroll we want to map to the horizontal animation
        end: () => `+=${scrollDistance + window.innerHeight + 200}`,
        scrub: 1,
        pin: true,
        anticipatePin: 1,
        // markers: true,
        onUpdate(self) {
          // update progress bar
          if (progressBar) progressBar.style.width = `${(self.progress * 100).toFixed(2)}%`;

          // compute which item is closest to center
          const centerX = window.innerWidth / 2;

          timelineItems.forEach((item) => {
            const rect = item.getBoundingClientRect();
            const distance = Math.abs(rect.left + rect.width / 2 - centerX);

            // when distance is small => active
            if (distance < 120) {
              item.classList.add("active");
              // ensure visible
              gsap.to(item, { opacity: 1, y: 0, scale: 1, duration: 0.5, ease: "power2.out" });
            } else if (distance < 300) {
              // visible but not active
              item.classList.remove("active");
              gsap.to(item, { opacity: 0.9, y: 0, scale: 0.98, duration: 0.5, ease: "power2.out" });
            } else {
              item.classList.remove("active");
              gsap.to(item, { opacity: 0.25, y: 40, scale: 0.9, duration: 0.5, ease: "power2.in" });
            }
          });
        },
        onLeave() {
          // when leaving forward, the animation has reached translateEnd
          // try to lock the visual position into the document flow and make sure the
          // following content starts after the timeline (prevent overlap).
          try {
            // remove transform and apply equivalent margin so the element stays visually where it was
            timeline.style.transform = "none";
            timeline.style.marginLeft = `${translateEnd}px`;

            // add a small bottom padding to the section equal to the horizontal overflow so the
            // next section begins below the visible timeline content. This is a conservative
            // safety net for cases where measurements shifted due to late-loading assets.
            const sec = document.querySelector('#timelineSection');
            if (sec) sec.style.paddingBottom = `${Math.max(0, horizontalOverflow)}px`;
          } catch (e) {}
        },
        onEnterBack() {
          // coming back into the pinned area - restore transform-based animation
          try {
            const sec = document.querySelector('#timelineSection');
            if (sec) sec.style.paddingBottom = "";
            timeline.style.marginLeft = "";
            gsap.set(timeline, { x: translateStart });
          } catch (e) {}
        },
        onKill() {
          // cleanup inline styles
          try {
            timeline.style.marginLeft = "";
            timeline.style.transform = "";
          } catch (e) {}
        }
      });
    };

    // initialize and re-init on resize
    computeAndInit();
    window.addEventListener("resize", () => {
      computeAndInit();
      ScrollTrigger.refresh();
    });
  }


  initMotivationScroll() {
    const motivationSection = document.querySelector("#motivationSection");
    const motivationTexts = document.querySelectorAll(".motivation-text");

    if (!motivationSection || motivationTexts.length === 0) {
      return;
    }

    motivationTexts.forEach((motivationText, i) => {
      gsap.fromTo(
        motivationText,
        { opacity: 0, y: 50 },
        {
          opacity: 1,
          y: 0,
          scrollTrigger: {
            trigger: motivationText,
            start: "bottom bottom",
            end: "center center",
            scrub: true,
            // markers: true,
          },
        }
      );
    });
  }

  initTimelineTextScroll(text) {
    const timelineTexts = document.querySelectorAll(text);

    timelineTexts.forEach((timelineText) => {
      let split = SplitText.create(timelineText, { type: "chars" });

      gsap.fromTo(
        split.chars,
        { autoAlpha: 0,
          y: 50
        },
        {
          autoAlpha: 1,
          y: 0,
          stagger: 0.02,
          scrollTrigger: {
            trigger: timelineText,
            start: "top bottom",
            end: "top 20%",
            scrub: true,
            // markers: true,
          },
          duration: 1,
        }
      );
    });
  }

}
