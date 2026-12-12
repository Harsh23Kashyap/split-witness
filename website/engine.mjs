export function deletionWitness(utility, bundle, other) {
  const threshold = utility[other];
  let residual = bundle;
  let best = null;
  while (true) {
    const removed = bundle ^ residual;
    const count = bitCount(removed);
    if (utility[residual] <= threshold) {
      const candidate = {
        removed,
        count,
        residual,
        residualValue: utility[residual],
        threshold,
      };
      if (
        !best ||
        count < best.count ||
        (count === best.count &&
          (candidate.residualValue < best.residualValue ||
            (candidate.residualValue === best.residualValue &&
              residual < best.residual)))
      )
        best = candidate;
    }
    if (residual === 0) break;
    residual = (residual - 1) & bundle;
  }
  return best;
}
export function bitCount(mask) {
  let count = 0;
  for (; mask; mask &= mask - 1) count++;
  return count;
}
export function inspect(instance, allocation) {
  const full = (1 << instance.items) - 1;
  const bundles = [allocation, full ^ allocation];
  const agents = instance.agents.map((agent, index) => {
    const witnesses = bundles.map((bundle, side) =>
      deletionWitness(agent.utility, bundle, bundles[1 - side]),
    );
    return {
      agent: index,
      values: bundles.map((b) => agent.utility[b]),
      witnesses,
      c: Math.max(...witnesses.map((w) => w.count)),
    };
  });
  return {
    allocation,
    bundles,
    c: Math.max(...agents.map((a) => a.c)),
    agents,
  };
}
export function itemNumbers(mask, items) {
  return Array.from({ length: items }, (_, i) => i).filter(
    (i) => mask & (1 << i),
  );
}
