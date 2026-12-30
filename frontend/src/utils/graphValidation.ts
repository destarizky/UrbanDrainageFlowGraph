import { Network } from '../types/drainage';

export interface GraphValidationIssue {
  id: string;
  severity: 'error' | 'warning';
  message: string;
  nodeIds: string[];
  edgeIds: string[];
}

export function validateNetwork(network: Network | null): GraphValidationIssue[] {
  if (!network || network.nodes.length === 0 || network.edges.length === 0) {
    return [{ id: 'empty-network', severity: 'error', message: 'Jaringan harus memiliki minimal satu node dan satu saluran.', nodeIds: network?.nodes.map((node) => node.id) ?? [], edgeIds: network?.edges.map((edge) => edge.id) ?? [] }];
  }

  const issues: GraphValidationIssue[] = [];
  const nodeById = new Map(network.nodes.map((node) => [node.id, node]));
  const inDegree = new Map(network.nodes.map((node) => [node.id, 0]));
  const outDegree = new Map(network.nodes.map((node) => [node.id, 0]));
  const adjacency = new Map(network.nodes.map((node) => [node.id, [] as string[]]));
  const selfLoops: string[] = [];
  const invalidEdges: string[] = [];
  const pairs = new Map<string, string[]>();

  for (const edge of network.edges) {
    if (!nodeById.has(edge.source) || !nodeById.has(edge.target)) {
      invalidEdges.push(edge.id);
      continue;
    }
    adjacency.get(edge.source)!.push(edge.target);
    inDegree.set(edge.target, inDegree.get(edge.target)! + 1);
    outDegree.set(edge.source, outDegree.get(edge.source)! + 1);
    if (edge.source === edge.target) selfLoops.push(edge.id);
    const key = `${edge.source}\u0000${edge.target}`;
    pairs.set(key, [...(pairs.get(key) ?? []), edge.id]);
  }

  if (invalidEdges.length) issues.push({ id: 'invalid-references', severity: 'error', message: 'Saluran merujuk node yang tidak tersedia.', nodeIds: [], edgeIds: invalidEdges });
  if (selfLoops.length) issues.push({ id: 'self-loop', severity: 'error', message: 'Saluran kembali ke node yang sama (self-loop).', nodeIds: [...new Set(network.edges.filter((edge) => selfLoops.includes(edge.id)).map((edge) => edge.source))], edgeIds: selfLoops });

  const duplicateEdges = [...pairs.values()].filter((ids) => ids.length > 1).flat();
  if (duplicateEdges.length) issues.push({ id: 'duplicate-edge', severity: 'warning', message: 'Ada beberapa saluran dengan arah dan pasangan node yang sama.', nodeIds: [...new Set(network.edges.filter((edge) => duplicateEdges.includes(edge.id)).flatMap((edge) => [edge.source, edge.target]))], edgeIds: duplicateEdges });

  const queue = network.nodes.filter((node) => inDegree.get(node.id) === 0).map((node) => node.id);
  const remainingInDegree = new Map(inDegree);
  let cursor = 0;
  while (cursor < queue.length) {
    const nodeId = queue[cursor++];
    for (const target of adjacency.get(nodeId) ?? []) {
      const nextDegree = remainingInDegree.get(target)! - 1;
      remainingInDegree.set(target, nextDegree);
      if (nextDegree === 0) queue.push(target);
    }
  }
  const residualNodes = network.nodes.filter((node) => remainingInDegree.get(node.id)! > 0).map((node) => node.id);
  const residualSet = new Set(residualNodes);
  const canReach = (start: string, destination: string): boolean => {
    const visited = new Set<string>();
    const stack = [start];
    while (stack.length) {
      const current = stack.pop()!;
      if (current === destination) return true;
      if (visited.has(current)) continue;
      visited.add(current);
      for (const next of adjacency.get(current) ?? []) if (residualSet.has(next) && !visited.has(next)) stack.push(next);
    }
    return false;
  };
  const cycleEdges = network.edges.filter((edge) => residualSet.has(edge.source) && residualSet.has(edge.target) && edge.source !== edge.target && canReach(edge.target, edge.source));
  if (cycleEdges.length) issues.push({ id: 'cycle', severity: 'error', message: 'Siklus ditemukan. Jaringan drainase harus berbentuk DAG.', nodeIds: [...new Set(cycleEdges.flatMap((edge) => [edge.source, edge.target]))], edgeIds: cycleEdges.map((edge) => edge.id) });

  const deadEnds = network.nodes.filter((node) => (node.type === 'inlet' || node.type === 'junction') && outDegree.get(node.id) === 0).map((node) => node.id);
  if (deadEnds.length) issues.push({ id: 'no-outgoing-edge', severity: 'warning', message: 'Inlet atau junction tidak memiliki saluran keluar.', nodeIds: deadEnds, edgeIds: [] });
  const isolatedOutlets = network.nodes.filter((node) => node.type === 'outlet' && inDegree.get(node.id) === 0).map((node) => node.id);
  if (isolatedOutlets.length) issues.push({ id: 'outlet-without-inflow', severity: 'warning', message: 'Outlet tidak memiliki saluran masuk.', nodeIds: isolatedOutlets, edgeIds: [] });

  return issues;
}
