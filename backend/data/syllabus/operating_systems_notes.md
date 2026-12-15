# Operating Systems: CPU Scheduling & Deadlocks

## CPU Scheduling Algorithms
1. **FCFS (First-Come, First-Served):** Non-preemptive; can suffer from the convoy effect.
2. **Round Robin (RR):** Preemptive time-quantum scheduling ideal for interactive time-sharing systems.
3. **SJF (Shortest Job First):** Provably minimizes average waiting time for a known burst distribution.

---

## Coffman Deadlock Conditions
A deadlock occurs if and only if all four conditions hold simultaneously:
1. Mutual Exclusion
2. Hold and Wait
3. No Preemption
4. Circular Wait
