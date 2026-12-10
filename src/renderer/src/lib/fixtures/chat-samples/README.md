# 024 samples (real Claude CLI 2.1.339, 2026-12-09)

- `partial-text.ndjson`: one turn of `claude -p --input-format stream-json --output-format stream-json --verbose --include-partial-messages` with the isolation flags of ADR 0011 and no tools. Usage, cost and session ids removed. Partial events carry `api_message_id`; the key of a block is `<api_message_id>:<index>`.
- No `thinking_delta` appeared on the default model, even with `--effort high` and `--settings '{"showThinkingSummaries":true}'`. The parser handles it if it arrives; unverified on real output.
- Interrupt probe (stdin kept open): `{"type":"control_request","request_id":"req-1","request":{"subtype":"interrupt"}}` returned `{"type":"control_response","response":{"subtype":"success","request_id":"req-1","response":{"still_queued":[]}}}`, the turn ended with `result` subtype `error_during_execution` (`is_error: true`), the session stayed open, and a second `user` line sent afterwards was answered normally.
- Second `user` line written while the first turn was still answering: it did not interrupt; it ran as a new turn after the first `result`.
- `system/init` lists `capabilities` including `interrupt_receipt_v1` and `interrupt_cancel_queued_v1`.
