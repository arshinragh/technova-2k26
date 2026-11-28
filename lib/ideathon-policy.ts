export function isIdeathonOpen(rank: number | null, opensAt: string | undefined, resultsPending: boolean, now: number): boolean {
    return rank !== null && rank >= 1 && rank <= 10000 && !resultsPending && !!opensAt && Number.isFinite(Date.parse(opensAt)) && now >= Date.parse(opensAt);
}
