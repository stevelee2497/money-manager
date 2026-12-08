@AGENTS.md

## Shell prompts

Claude Code's "Contains brace with quote character (expansion obfuscation)" check can't be turned off with an allow rule. Avoid triggering it: create or change files with the Write / Edit tools, not heredocs, `python -c` or `sed` with JSON-like `{"…"}` in a Bash command. Keep Bash for short commands (`npm`, `git`, `ls`).

Read files with the Read tool (several Read calls in parallel), never with Bash loops, `cat`, `head`, `sed -n` or `echo` chains like `for f in ...; do cat "$f"; done`. Those compound commands always ask for permission. One simple command per Bash call. No `for` loops, and no `&&` / `;` chains mixing in `cd`.
