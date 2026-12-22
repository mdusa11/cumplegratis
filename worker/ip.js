// En IPv6 cada conexión tiene un /64 entero: se cuenta por prefijo, no por dirección.
export function ipKey(ip) {
  if (!ip?.includes(":")) return ip ?? "local";
  const [head, tail] = ip.split("::");
  const left = head ? head.split(":") : [];
  const right = tail ? tail.split(":") : [];
  const full = tail === undefined ? left : [...left, ...Array(Math.max(0, 8 - left.length - right.length)).fill("0"), ...right];
  return full.slice(0, 4).map((x) => parseInt(x, 16).toString(16)).join(":");
}
