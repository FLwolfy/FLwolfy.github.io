export function wrap(index, size) {
  return ((index % size) + size) % size;
}

export function follow(position, target, elapsed, reducedMotion = false) {
  if (reducedMotion || Math.abs(target - position) < .002) return target;
  return position + (target - position) * (1 - Math.exp(-elapsed / 85));
}

export function wheelPose(distance) {
  const angle = distance * .36;
  return {
    x: (Math.cos(angle) - 1) * 110,
    y: Math.sin(angle) * 152,
    scale: Math.max(.78, 1 - Math.abs(distance) * .09),
    opacity: Math.max(0, 1 - Math.abs(distance) * .34),
  };
}
