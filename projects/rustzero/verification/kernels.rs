/// Visit count after one successful traversal. Callers reserve one count of headroom.
pub fn next_visit_count(count: u32) -> u32 {
    count + 1
}

/// Index of a canonical source square and direction in the policy head.
pub fn policy_index(square: u32, direction: u32) -> u32 {
    square * 3 + direction
}
