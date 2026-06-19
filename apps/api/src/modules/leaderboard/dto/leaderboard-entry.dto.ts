/** One leaderboard row (AC-7). `rank` is 1-based, assigned after sorting. */
export interface LeaderboardEntryDto {
  rank: number;
  playerName: string;
  score: number;
  category: string;
  createdAt: Date;
}
