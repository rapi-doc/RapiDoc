---
sidebar_label: Errors
sidebar_icon: warning
---

# Errors and Status Codes

Every error is a problem document, with {title, status, detail} in its body.

<!-- Keep this list in step with common.yaml: codes > 499 are ours -->

| Status | Means | What to do |
| :--- | :--- | :--- |
| `400` | The request is not valid | Read `detail` |
| `403` | Your role may not do this | Ask for another role |
| `404` | There is nothing at `/pet/{petId}` | Check the ID |
| `409` | Someone else took the slot | Pick another one |
| `429` | Too many requests | Wait, then try again |
