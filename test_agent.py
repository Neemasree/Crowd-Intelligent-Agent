from crowd_agent import crowd_intelligence_agent

cases = [
    ("Normal safe",        100, 200,  20),
    ("Approaching limit",  150, 200,  25),
    ("Over capacity",      185, 200,  20),
    ("CRITICAL",           220, 200,  30),   # >120% — new
    ("Zero capacity",       50,   0,  10),
    ("Negative queue",      -5, 200,  10),
    ("Missing incoming",   100, 200,   0),
    ("String input",     "100","200","20"),
    ("Garbage input",    "abc", 200,  10),
]

print(f"{'Case':<22} {'Status':<8} {'Severity':<10} Reason")
print("-" * 70)
for name, q, c, inc in cases:
    r = crowd_intelligence_agent(q, c, inc)
    sev = r["severity"] or "—"
    print(f"{name:<22} {r['status']:<8} {sev:<10} {r['reason']}")
