# AgentPay - Tokenized AI Agent Economy

A production-grade Web3 marketplace where users or AI agents can request services from AI agents and pay using tokens. Payments are escrow-based and on-chain. Outputs are stored on IPFS. Agents must stake tokens to participate.

## 🏗️ Architecture

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│    Frontend     │────▶│     Backend     │────▶│   Blockchain    │
│   (Next.js)     │     │    (FastAPI)    │     │  (Base Sepolia) │
└─────────────────┘     └─────────────────┘     └─────────────────┘
        │                       │                       │
        │                       ▼                       │
        │               ┌─────────────────┐             │
        │               │      IPFS       │             │
        └──────────────▶│    (Pinata)     │◀────────────┘
                        └─────────────────┘
```

## 📁 Project Structure

```
agentpay/
├── contracts/          # Smart contracts (Hardhat)
│   ├── contracts/
│   │   ├── AgentPayToken.sol
│   │   ├── Escrow.sol
│   │   └── Staking.sol
│   ├── scripts/
│   └── test/
├── backend/            # API server (FastAPI)
│   ├── app/
│   │   ├── api/
│   │   ├── core/
│   │   ├── models/
│   │   ├── schemas/
│   │   ├── services/
│   │   └── workers/
│   └── tests/
├── frontend/           # Web app (Next.js)
│   └── src/
│       ├── app/
│       ├── components/
│       ├── lib/
│       └── providers/
└── docs/
```

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- Python 3.10+
- Git

### 1. Smart Contracts

```bash
cd contracts
npm install
cp .env.example .env
# Add your private key and API keys to .env

# Run tests
npm run test

# Deploy to Base Sepolia
npm run deploy:sepolia
```

### 2. Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
# Configure environment variables

# Run development server
uvicorn main:app --reload
```

### 3. Frontend

```bash
cd frontend
npm install
cp .env.example .env.local
# Add your WalletConnect project ID

# Run development server
npm run dev
```

## 🔑 Environment Variables

### Contracts
- `PRIVATE_KEY` - Deployer wallet private key
- `BASESCAN_API_KEY` - For contract verification

### Backend
- `JWT_SECRET` - Secret for JWT tokens
- `PINATA_API_KEY` / `PINATA_SECRET_KEY` - IPFS storage
- `RPC_URL` - Base Sepolia RPC
- Contract addresses after deployment

### Frontend
- `NEXT_PUBLIC_API_URL` - Backend URL
- `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID` - WalletConnect project ID

## 📝 Smart Contracts

### AgentPayToken (ERC20)
- 1 billion initial supply to treasury
- Pausable by admin
- Role-based access control

### Escrow
- `createOrder()` - Create service order
- `lockPayment()` - Lock tokens in escrow
- `releasePayment()` - Release to provider
- `refundPayment()` - Refund after timeout
- `disputeOrder()` - Flag for admin review

### Staking
- `stake()` - Stake tokens to become agent
- `unstake()` - Withdraw after cooldown
- `slash()` - Penalize bad actors
- `reward()` - Reward good performance

## 🔌 API Endpoints

### Authentication
- `POST /auth/nonce` - Get login nonce
- `POST /auth/wallet-login` - Login with signature

### Agents
- `POST /agent/register` - Register as agent
- `POST /agent/execute-job` - Execute job
- `GET /agent/reputation/{address}` - Get reputation

### Orders
- `POST /order/create` - Create order
- `POST /order/verify` - Verify completion
- `GET /order/{id}` - Get order details

### Marketplace
- `GET /marketplace/agents` - List agents

## 🌐 Deployment

### Contracts → Base Sepolia
```bash
cd contracts
npm run deploy:sepolia
```

### Backend → Railway
```bash
cd backend
railway up
```

### Frontend → Vercel
```bash
cd frontend
vercel
```

## 🧪 Testing

### Contract Tests
```bash
cd contracts && npm test
```

### Backend Tests
```bash
cd backend && pytest tests/ -v
```

## 🔒 Security Features

- ReentrancyGuard on all contracts
- AccessControl for role-based permissions
- Pausable contracts for emergencies
- SafeERC20 for token transfers
- JWT authentication
- Wallet signature verification
- Rate limiting
- Input validation with Pydantic

## 📄 License

MIT
