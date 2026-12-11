#!/bin/sh
# Rejects commit messages that break the xT `type(scope): description` rule. Managed by xt-toolkit lint/
msg_file="$1"
subject=$(head -n1 "$msg_file")

case "$subject" in Merge\ *|fixup!\ *|squash!\ *) exit 0 ;; esac

fail() { echo "commit-msg: $1" >&2; echo "  subject: $subject" >&2; exit 1; }

echo "$subject" | grep -Eq '^(feat|fix|tweak|refactor|perf|style|docs|test|chore|build|revert)(\([a-z0-9._/-]+\))?: ' ||
	fail "subject must be type(scope): description, type one of feat fix tweak refactor perf style docs test chore build revert"
echo "$subject" | grep -Eq '^[a-z]+(\([^)]*\))?: [a-z0-9]' || fail "description starts lowercase"
echo "$subject" | grep -Eq '\.$' && fail "no trailing period"
[ "${#subject}" -le 72 ] || fail "subject is ${#subject} chars, max 72"
grep -Eiq '^co-authored-by: .*(claude|anthropic|noreply@anthropic)|generated (with|by) |claude code' "$msg_file" &&
	fail "no generated-by or AI co-author lines"
exit 0
