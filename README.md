# KrakenFlex Back End Test - Solution

## Overview

This solution implements a TypeScript program that retrieves outage data from the KrakenFlex API, filters it based on date and device criteria, attaches device display names, and posts the enriched data back to the API.

## Features

- Retrieves all outages from the KrakenFlex API
- Filters outages for the "norwich-pear-tree" site
- Applies date filtering (outages beginning on or after 2022-01-01)
- Filters by device ID (only includes devices present at the site)
- Attaches device display names to each outage
- Posts enriched outages back to the API
- **Resilient to API failures with exponential backoff retry logic** (bonus requirement)

## Prerequisites

- Node.js (version 14+ recommended)
- npm

## Installation

Install dependencies:

```bash
npm install
```

## Configuration

Create a `.env` file in the project root with the following variables:

```env
API_KEY=your_api_key_here
BASE_URL=https://api.krakenflex.systems/interview-tests-mock-api/v1
SITE_ID=norwich-pear-tree
CUTOFF_DATE=2022-01-01T00:00:00.000Z
```

A template `.env.example` file is provided for reference.

## Running the Program

### Production Mode (build and run)
```bash
npm start
```

This will:
1. Compile TypeScript to JavaScript
2. Execute the compiled code from the `dist/` directory

## Running Tests

Run all tests:
```bash
npm test
```

Run tests with coverage report:
```bash
npm test -- --coverage
```

## Building

To compile TypeScript to JavaScript without running:

```bash
npm run build
```

The compiled output will be in the `dist/` directory.

## Architecture

### Project Structure

```
├── src/
│   ├── index.ts                    # Main entry point and business logic
│   ├── KrakenFlexApiClient.ts      # API client with retry logic
│   ├── types.ts                    # TypeScript type definitions
│   └── *.test.ts                   # Unit tests
├── dist/                           # Compiled JavaScript (generated)
├── .env                            # Environment variables (not in git)
├── .env.example                    # Environment variables template
├── package.json                    # Dependencies and scripts
├── tsconfig.json                   # TypeScript configuration
└── jest.config.js                  # Jest test configuration
```

### Key Components

- **`src/index.ts`**: Main entry point containing the business logic for fetching, filtering, and posting outage data
- **`src/KrakenFlexApiClient.ts`**: HTTP client wrapper with built-in retry mechanism for handling transient API failures
- **`src/types.ts`**: TypeScript interfaces for type safety (Outage, SiteInfo, Device, EnhancedOutage)

## Implementation Details

### Retry Logic (Bonus Requirement)

The API client implements exponential backoff for handling HTTP 500 errors:

- **Max retries**: 5 attempts
- **Initial delay**: 1 second
- **Backoff strategy**: Exponential (doubles each retry: 1s, 2s, 4s, 8s, 16s)
- **Retry conditions**: Only retries on HTTP 500 (Internal Server Error)
- **Non-retryable errors**: 403 (Forbidden), 404 (Not Found), 429 (Rate Limit) fail immediately

This ensures the program is resilient to temporary API failures while avoiding unnecessary retries for permanent errors.

### Filtering Logic

The program filters outages based on two criteria (both must be satisfied):

1. **Date filter**: Outage begin date >= 2022-01-01T00:00:00.000Z
2. **Device filter**: Outage device ID must exist in the site's device list

### Data Transformation

For each filtered outage, the program:
1. Retains all original fields (id, begin, end)
2. Adds a `name` field containing the device's display name from the site information

## Technologies Used

- **TypeScript**: Type-safe JavaScript for better code quality
- **Node.js**: Runtime environment
- **Axios**: HTTP client for API requests
- **Jest**: Testing framework
- **ts-jest**: TypeScript support for Jest
- **dotenv**: Environment variable management

## Error Handling

- API errors are propagated with descriptive messages
- Network failures trigger retry logic (for 500 errors)
- Process exits with error code 1 on unrecoverable failures
- All errors are logged to stderr for debugging

## Testing Strategy

The test suite includes:

- **Unit tests**: API client methods (getOutages, getSiteInfo, postSiteOutages)
- **Retry mechanism tests**: Exponential backoff behavior, max retry limits
- **Error handling tests**: Various HTTP error codes (403, 404, 429, 500)

## Notes

- The API key is stored in the `.env` file and excluded from version control for security
- All dates are in ISO 8601 format
- The program uses strict TypeScript configuration for maximum type safety

## Use of AI
- AI was used to generate this readme, all other parts have been written by a human