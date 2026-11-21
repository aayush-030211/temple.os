import { MotionValue, useSpring, useTransform } from "framer-motion";

export function useDockMagnification(
  mouseX: MotionValue<number>,
  iconRef: React.RefObject<HTMLDivElement | null>
) {
  const distance = useTransform(mouseX, (val: number) => {
    const bounds = iconRef.current?.getBoundingClientRect();
    if (!bounds || val === Infinity) return 200;
    const center = bounds.left + bounds.width / 2;
    return Math.abs(val - center);
  });

  const scaleSync = useTransform(distance, [0, 80, 160], [1.45, 1.2, 1.0]);
  const yOffsetSync = useTransform(distance, [0, 80, 160], [-12, -5, 0]);

  const scale = useSpring(scaleSync, {
    stiffness: 300,
    damping: 22,
  });

  const yOffset = useSpring(yOffsetSync, {
    stiffness: 300,
    damping: 22,
  });

  return { scale, yOffset };
}
