import { useEffect, useState, useRef } from "react";
import { gsap } from "gsap";
import { ArrowDownRight, Sparkles } from "lucide-react";

export const OnboardingHint = () => {
  const [showHint, setShowHint] = useState(false);
  const [targetPosition, setTargetPosition] = useState<{
    x: number;
    y: number;
    width: number;
    height: number;
  } | null>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const pointerRef = useRef<HTMLDivElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const sparkleRefs = useRef<HTMLDivElement[]>([]);

  useEffect(() => {
    // Check if hint has been shown in this session
    const hasSeenHint = sessionStorage.getItem("onboarding-hint-shown");
    if (hasSeenHint) return;

    // Wait for page to load and find the "Our Work" menu item
    const findTarget = (attempt = 0) => {
      // Find all "Our Work" links
      const allLinks = document.querySelectorAll('nav a[href="/portfolio"]');
      
      // Prioritize visible links (desktop menu is usually visible)
      let targetLink: Element | null = null;
      
      for (const link of allLinks) {
        const rect = link.getBoundingClientRect();
        // Check if element is visible and in viewport
        if (
          rect.width > 0 &&
          rect.height > 0 &&
          rect.top >= 0 &&
          rect.left >= 0 &&
          rect.bottom <= window.innerHeight &&
          rect.right <= window.innerWidth
        ) {
          targetLink = link;
          break;
        }
      }

      // If no visible link found, use the first one (might be in mobile menu)
      if (!targetLink && allLinks.length > 0) {
        targetLink = allLinks[0];
      }

      if (targetLink) {
        const rect = targetLink.getBoundingClientRect();
        // Only show if element has valid dimensions
        if (rect.width > 0 && rect.height > 0) {
          setTargetPosition({
            x: rect.left + rect.width / 2,
            y: rect.top + rect.height / 2,
            width: rect.width,
            height: rect.height,
          });
          setShowHint(true);
          return;
        }
      }

      // Retry up to 5 times with increasing delays
      if (attempt < 5) {
        setTimeout(() => findTarget(attempt + 1), 300 + attempt * 200);
      }
    };

    // Initial delay to let page render
    const timer = setTimeout(() => {
      findTarget();
    }, 1000);

    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!showHint || !targetPosition || !hintRef.current) return;

    const hint = hintRef.current;
    const pointer = pointerRef.current;
    const tooltip = tooltipRef.current;

    // Calculate positions with smart positioning
    const isMobile = window.innerWidth < 768;
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    
    // Smart tooltip positioning - avoid edges
    let tooltipX: number;
    let tooltipY: number;
    
    if (isMobile) {
      // Mobile: center horizontally, position below target
      tooltipX = viewportWidth / 2;
      tooltipY = Math.min(targetPosition.y + 100, viewportHeight - 200);
    } else {
      // Desktop: position to the left of target, or right if too close to left edge
      if (targetPosition.x < 400) {
        // Target is on left side, show tooltip to the right
        tooltipX = targetPosition.x + 120;
      } else {
        // Target is on right side, show tooltip to the left
        tooltipX = targetPosition.x - 200;
      }
      tooltipY = Math.max(100, Math.min(targetPosition.y - 100, viewportHeight - 250));
    }

    // Position tooltip
    if (tooltip) {
      gsap.set(tooltip, {
        x: tooltipX,
        y: tooltipY,
        opacity: 0,
        scale: 0.8,
      });
    }

    // Position pointer
    if (pointer) {
      gsap.set(pointer, {
        x: targetPosition.x,
        y: targetPosition.y,
        opacity: 0,
        scale: 0,
      });
    }

    // Animate in
    const tl = gsap.timeline();
    
    // Pointer animation - pulsing and pointing
    if (pointer) {
      tl.to(pointer, {
        opacity: 1,
        scale: 1,
        duration: 0.5,
        ease: "back.out(1.7)",
      })
        .to(
          pointer,
          {
            scale: 1.2,
            duration: 0.3,
            ease: "power2.inOut",
            repeat: 2,
            yoyo: true,
          },
          "-=0.2"
        )
        .to(
          pointer,
          {
            x: targetPosition.x + (isMobile ? 0 : 5),
            y: targetPosition.y + (isMobile ? 5 : 0),
            duration: 0.4,
            ease: "power2.out",
          },
          "-=0.1"
        );
    }

    // Tooltip animation
    if (tooltip) {
      tl.to(
        tooltip,
        {
          opacity: 1,
          scale: 1,
          duration: 0.6,
          ease: "back.out(1.4)",
        },
        "-=0.4"
      );
    }

    // Sparkle animations
    sparkleRefs.current.forEach((sparkle, index) => {
      if (sparkle) {
        const angle = (index * 360) / sparkleRefs.current.length;
        const distance = 30;
        const x = Math.cos((angle * Math.PI) / 180) * distance;
        const y = Math.sin((angle * Math.PI) / 180) * distance;

        gsap.fromTo(
          sparkle,
          {
            opacity: 0,
            scale: 0,
            x: targetPosition.x,
            y: targetPosition.y,
          },
          {
            opacity: 1,
            scale: 1,
            x: targetPosition.x + x,
            y: targetPosition.y + y,
            duration: 0.8,
            delay: 0.3 + index * 0.1,
            ease: "power2.out",
          }
        );
      }
    });

    // Auto-hide after 1.5 seconds
    const hideTimer = setTimeout(() => {
      const hideTl = gsap.timeline({
        onComplete: () => {
          setShowHint(false);
          sessionStorage.setItem("onboarding-hint-shown", "true");
        },
      });

      hideTl
        .to([pointer, tooltip], {
          opacity: 0,
          scale: 0.8,
          duration: 0.4,
          ease: "power2.in",
        })
        .to(
          sparkleRefs.current,
          {
            opacity: 0,
            scale: 0,
            duration: 0.3,
            ease: "power2.in",
          },
          "-=0.2"
        );
    }, 1500);

    return () => {
      clearTimeout(hideTimer);
      gsap.killTweensOf([pointer, tooltip, ...sparkleRefs.current]);
    };
  }, [showHint, targetPosition]);

  if (!showHint || !targetPosition) return null;

  const isMobile = window.innerWidth < 768;

  return (
    <div
      ref={hintRef}
      className="fixed inset-0 z-[100] pointer-events-none"
      style={{ isolation: "isolate" }}
    >
      {/* Animated pointer */}
      <div
        ref={pointerRef}
        className="absolute w-6 h-6 pointer-events-none"
        style={{
          transform: "translate(-50%, -50%)",
        }}
      >
        {/* Outer pulsing ring */}
        <div
          className="absolute inset-0 rounded-full border-2 border-primary"
          style={{
            animation: "pulse-ring 1.5s ease-in-out infinite",
          }}
        />
        {/* Inner dot */}
        <div className="absolute inset-2 rounded-full bg-primary shadow-lg shadow-primary/50" />
        {/* Glow effect */}
        <div className="absolute inset-0 rounded-full bg-primary/30 blur-md" />
      </div>

      {/* Sparkles around pointer */}
      {[...Array(6)].map((_, i) => (
        <div
          key={i}
          ref={(el) => {
            if (el) sparkleRefs.current[i] = el;
          }}
          className="absolute w-2 h-2 pointer-events-none"
          style={{
            transform: "translate(-50%, -50%)",
          }}
        >
          <Sparkles className="w-full h-full text-primary" />
        </div>
      ))}

      {/* Tooltip/Speech bubble */}
      <div
        ref={tooltipRef}
        className="absolute pointer-events-none"
        style={{
          width: isMobile ? "280px" : "320px",
          transform: "translate(-50%, -50%)",
        }}
      >
        <div className="relative bg-gradient-to-br from-card/95 via-card/90 to-card/95 backdrop-blur-xl border border-primary/40 rounded-2xl p-4 md:p-5 shadow-2xl shadow-primary/20">
          {/* Arrow pointing to target */}
          <div
            className="absolute w-0 h-0"
            style={{
              ...(isMobile
                ? {
                    left: "50%",
                    top: "-8px",
                    transform: "translateX(-50%)",
                    borderLeft: "8px solid transparent",
                    borderRight: "8px solid transparent",
                    borderTop: "8px solid hsl(var(--card))",
                  }
                : {
                    right: "-8px",
                    top: "50%",
                    transform: "translateY(-50%)",
                    borderTop: "8px solid transparent",
                    borderBottom: "8px solid transparent",
                    borderRight: "8px solid hsl(var(--card))",
                  }),
              filter: "drop-shadow(0 2px 4px rgba(239, 68, 68, 0.2))",
            }}
          />

          {/* Content */}
          <div className="relative z-10">
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 mt-0.5">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-primary-glow flex items-center justify-center">
                  <ArrowDownRight className="w-4 h-4 text-primary-foreground" />
                </div>
              </div>
              <div className="flex-1">
                <p className="text-sm md:text-base text-foreground leading-relaxed font-medium">
                  If you want to see our work, go to our{" "}
                  <span className="text-primary font-bold">Works</span> section
                  and download our portfolio PDF.
                </p>
              </div>
            </div>
          </div>

          {/* Decorative glow */}
          <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-primary/10 via-transparent to-primary/5 opacity-50 pointer-events-none" />
        </div>
      </div>

      {/* Animated background overlay (subtle) */}
      <div
        className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-primary/5 pointer-events-none"
        style={{
          animation: "fade-in-out 1.5s ease-in-out",
        }}
      />

      <style>{`
        @keyframes pulse-ring {
          0% {
            transform: scale(1);
            opacity: 1;
          }
          100% {
            transform: scale(2);
            opacity: 0;
          }
        }
        
        @keyframes fade-in-out {
          0%, 100% {
            opacity: 0;
          }
          50% {
            opacity: 1;
          }
        }
      `}</style>
    </div>
  );
};

