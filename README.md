# log-secret-redactor-fast

Entry for the make.fun contest **Fastest Log Secret Redactor: Mask PII & Keys**, slug
`u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f`.

The program reads the one log file in `/input`, replaces keys, then emails, then cards in the
brief's order, and writes every other byte unchanged to `/output`. Keys and cards are handed to
JavaScript's own engine, which scans both patterns linearly. Emails are found by hand, anchored
on each `@`, because the email pattern backtracks quadratically when the engine tries it at every
position of a long run of local part characters. The file is read and written as latin1 so bytes
and characters stay one to one and the engine keeps one byte strings throughout. A file with no
`sk_`, `pk_` or `mfk_` prefix skips the key pass. The result is byte identical to the brief's
three replace calls, which I checked on the kit examples, on 220 random and edge cases, and on
generated four megabyte logs with sparse, dense and snake_case content. The whole program lives
in `main.ts` as plain JavaScript, so Node runs it as it stands.

[![make.fun contest](https://make.fun/badge/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f.svg)](https://make.fun/bounty/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f)
[![contest rank](https://make.fun/badge/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f/gagbe88/log-secret-redactor-fast/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f)
[![contest reward](https://make.fun/badge/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f/gagbe88/log-secret-redactor-fast/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f)
