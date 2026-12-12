# ProjectCourier

### AI-assisted first-mile pickup coordination for Sri Lanka

ProjectCourier turns pickup requests arriving by email into structured operational records. It combines AI-assisted message extraction with account identification, pickup scheduling, courier-route matching, and customer email replies in one first-mile operations interface.

**[Open the live ProjectCourier demo](https://projectcourier.vercel.app/)**

> **AIDA X AI Hackathon — 3rd Place (December 2026).** ProjectCourier advanced from the Top 15 shortlisted teams to the Top 5 grand finalists among 44 participating teams. The achievement was recognized by senior leadership of Advantis Group (Hayleys Advantis Limited).

---

## The challenge

First-mile pickup requests often arrive as free-form emails. Staff may need to copy customer details into another system, interpret dates and times, find the right account and collection location, identify an available courier, and send a confirmation. That work can be repetitive and error-prone, especially when requests use inconsistent wording or omit familiar details.

## The solution

ProjectCourier brings those steps together in a single workflow. When connected to a mailbox, the system can inspect incoming messages, extract pickup information with an AI provider, save a pickup record, match it against configured accounts, facilities, courier routes, and capacity, and send a reply in the email thread when the request is processed.

The operations team can review inbox activity and pickup status through the control panel. Requests that cannot be matched to operational settings remain visible for follow-up instead of being silently assigned to an unrelated courier.

## How it works

1. **Receive:** ProjectCourier checks the connected Gmail inbox for new messages.
2. **Understand:** The configured AI model identifies pickup intent and extracts relevant details such as the account, contact, address, city, item count, and requested time.
3. **Resolve:** The application matches the request to configured account and pickup-facility records. If no account number is provided, cash pickup can be used as the account category.
4. **Route:** The scheduler checks the pickup location and time against configured courier routes and capacity.
5. **Record and respond:** The pickup is saved with its processing status. When processing succeeds, ProjectCourier replies to the customer with the pickup reference and scheduling information.
6. **Review:** Staff can monitor pending and scheduled pickups and inspect extracted email details in the operations interface.

## Main capabilities

- Gmail connection and inbox synchronization
- AI extraction of pickup requests from natural-language email
- Recognition of common time expressions, including time-only requests interpreted using the email’s received date in Sri Lanka time
- Account matching, with a cash-pickup fallback when an account number is absent
- Pickup record creation with a unique reference
- Courier assignment based on configured coverage routes, facilities, and capacity
- Automatic customer replies in the original email thread when processing completes
- Pending status and visible review details when a route or operational match is unavailable
- Manual pickup entry and pickup-status monitoring
- Duplicate-message protection and retry handling for temporary AI-service failures

## Technology

| Area | Technology |
| --- | --- |
| Web application | Next.js 16, React 19, TypeScript |
| Data storage | MongoDB Atlas, Mongoose |
| Email integration | Gmail API, Google OAuth 2.0 |
| AI extraction | OpenRouter API, `openai/gpt-oss-120b` |
| Validation | Zod |
| Interface icons | Lucide React |

## Benefits

- **Less repetitive data entry:** Pickup details are extracted from the message instead of being retyped field by field.
- **Faster request handling:** Email intake, pickup creation, route matching, and customer response are connected in one workflow.
- **More consistent records:** Structured extraction and validation help standardize operational information from varied email formats.
- **Clearer exception handling:** Requests that cannot be safely matched remain pending with an explanation for staff review.
- **Better customer communication:** Successful requests can receive a reply with a traceable pickup reference and assigned courier details.
- **Sri Lanka-focused scheduling:** The system interprets time-only requests using Sri Lanka’s `Asia/Colombo` timezone.

## AIDA X achievement

ProjectCourier earned **3rd place at the Advantis AIDA X AI Hackathon in December 2026**, competing among 44 teams. The team progressed from the Top 15 shortlisted teams to the Top 5 grand finalists. The achievement received recognition from senior leadership of Advantis Group (Hayleys Advantis Limited).

## Project status and operating considerations

ProjectCourier is a working proof of concept. Live scheduling depends on accurate account, facility, courier-route, and capacity records being configured for the operating area. When the system cannot find a valid match, it leaves the pickup pending for staff review.

The public demo is intended to demonstrate the product experience. Do not submit real customer, courier, or confidential business information through a publicly accessible demo unless access and data handling have been appropriately restricted for that use.

## About

- **Project:** ProjectCourier — AI-powered first-mile pickup automation
- **Creator:** Prabath Jayasuriya
- **Live demo:** [projectcourier.vercel.app](https://projectcourier.vercel.app/)
