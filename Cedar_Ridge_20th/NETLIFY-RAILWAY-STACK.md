# Cedar Ridge 20th Anniversary - Netlify + Railway Stack
**Target: Under $20 CAD/month with Railway backend when needed**

## 💰 **Optimized Cost Structure**

### **Primary Stack: Netlify-First**
| Service | Cost (CAD) | Purpose |
|---------|------------|---------|
| **Netlify** | $0 (Free: 100GB, 300 build mins) | Static hosting + Forms + Functions |
| **Railway** | $0 (Free: $5 USD credit/month) | Backend APIs when needed |
| **Cloudflare** | $0 (Free tier) | CDN + Security |
| **GitHub** | $0 (Public repo) | Git-based CMS |
| **Total** | **$0-5/month** | Full-stack capability |

### **Scale-Up Option: Netlify Pro + Railway**
| Service | Cost (CAD) | Purpose |
|---------|------------|---------|
| **Netlify Pro** | $25 CAD | Advanced features + more builds |
| **Railway Hobby** | $7 CAD | Persistent backend |
| **Total** | **$32 CAD** | Only if needed at scale |

---

## 🚀 **Netlify-Optimized Architecture**

### **Static-First with Progressive Enhancement**
```
┌─────────────────────────────────────────────┐
│                 Netlify                     │
│  ┌─────────────┐  ┌─────────────────────┐   │
│  │   Static    │  │   Serverless        │   │
│  │   Next.js   │  │   Functions         │   │
│  │   Site      │  │   (Forms/API)       │   │
│  └─────────────┘  └─────────────────────┘   │
└─────────────────────────────────────────────┘
                    │
                    ▼
┌─────────────────────────────────────────────┐
│              Railway                        │
│  ┌─────────────────────────────────────┐    │
│  │         Node.js Backend             │    │
│  │      (Only if complex logic         │    │
│  │       or database needed)           │    │
│  └─────────────────────────────────────┘    │
└─────────────────────────────────────────────┘
```

---

## 📝 **Forms Strategy: Netlify Forms (Recommended)**

### **Built-in Netlify Forms (Free)**
```html
<!-- Simple contact form -->
<form name="contact" method="POST" data-netlify="true" data-netlify-honeypot="bot-field">
  <input type="hidden" name="form-name" value="contact" />
  
  <!-- Honeypot for spam protection -->
  <input type="hidden" name="bot-field" />
  
  <input type="text" name="name" placeholder="Your Name" required />
  <input type="email" name="email" placeholder="Your Email" required />
  <textarea name="message" placeholder="Your Message" required></textarea>
  
  <button type="submit">Send Message</button>
</form>
```

### **Enhanced Forms with Netlify Functions**
```typescript
// netlify/functions/enhanced-contact.ts
export const handler = async (event, context) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  const data = JSON.parse(event.body);
  
  // Validate with Zod
  const result = contactFormSchema.safeParse(data);
  if (!result.success) {
    return {
      statusCode: 400,
      body: JSON.stringify({ error: 'Validation failed', errors: result.error.errors })
    };
  }

  // Enhanced spam detection
  const spamScore = calculateSpamScore(result.data);
  if (spamScore > 30) {
    return {
      statusCode: 429,
      body: JSON.stringify({ error: 'Submission flagged as spam' })
    };
  }

  // Send email notification
  await sendEmailNotification(result.data);
  
  // Store in Netlify Forms (automatic)
  return {
    statusCode: 200,
    body: JSON.stringify({ success: true, message: 'Thank you for your message!' })
  };
};
```

### **Benefits of Netlify Forms**
✅ **Zero setup required** - Just add `data-netlify="true"`  
✅ **Spam filtering included** - Built-in Akismet integration  
✅ **Form submissions dashboard** - View/export submissions  
✅ **Email notifications** - Automatic alerts  
✅ **100 submissions/month free** - Perfect for Cedar Ridge volume  

---

## 🗄️ **Database Strategy: Railway When Needed**

### **When to Use Railway**
- **User registration/login** systems
- **Complex program booking** with availability tracking
- **Real-time features** like chat or notifications
- **Advanced analytics** and reporting

### **Railway Setup (If Needed)**
```typescript
// railway-backend/src/index.ts
import express from 'express';
import { PrismaClient } from '@prisma/client';
import cors from 'cors';

const app = express();
const prisma = new PrismaClient();

app.use(cors({
  origin: ['https://cedarridge.netlify.app', 'https://cedarridge.com']
}));

app.use(express.json());

// Program booking endpoint
app.post('/api/bookings', async (req, res) => {
  const booking = await prisma.booking.create({
    data: req.body
  });
  res.json(booking);
});

// Get available spots
app.get('/api/programs/:id/availability', async (req, res) => {
  const availability = await prisma.program.findUnique({
    where: { id: req.params.id },
    include: { bookings: true }
  });
  res.json(availability);
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`🚂 Railway backend running on port ${PORT}`);
});
```

### **Railway Deployment**
```bash
# railway.json
{
  "build": {
    "builder": "NIXPACKS"
  },
  "deploy": {
    "startCommand": "npm start",
    "healthcheckPath": "/health"
  }
}
```

---

## 🔧 **Updated Build Process**

### **Netlify Configuration**
```toml
# netlify.toml
[build]
  publish = "out"
  command = "npm run build:netlify"

[build.environment]
  NODE_VERSION = "18"
  NPM_FLAGS = "--production=false"

[[redirects]]
  from = "/api/*"
  to = "/.netlify/functions/:splat"
  status = 200

[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200

[functions]
  directory = "netlify/functions"
  node_bundler = "esbuild"

[[headers]]
  for = "/*"
  [headers.values]
    X-Frame-Options = "DENY"
    X-XSS-Protection = "1; mode=block"
    X-Content-Type-Options = "nosniff"

[[headers]]
  for = "/images/*"
  [headers.values]
    Cache-Control = "public, max-age=31536000, immutable"

[[headers]]
  for = "*.js"
  [headers.values]
    Cache-Control = "public, max-age=31536000, immutable"

[[headers]]
  for = "*.css"
  [headers.values]
    Cache-Control = "public, max-age=31536000, immutable"
```

### **Build Scripts**
```json
{
  "scripts": {
    "build:netlify": "npm run optimize-images && next build && next export",
    "dev": "next dev",
    "build": "next build",
    "export": "next export",
    "deploy:netlify": "netlify deploy --prod --dir=out",
    "functions:dev": "netlify dev"
  }
}
```

---

## 📊 **Performance Benefits**

### **Netlify Edge Network**
- **Global CDN** - 100+ edge locations
- **Smart routing** - Automatic fastest path
- **Instant cache invalidation** - Zero stale content
- **Branch deploys** - Preview changes safely

### **Railway Performance**
- **Global regions** - Deploy close to users
- **Auto-scaling** - Handle traffic spikes
- **Built-in metrics** - Monitor performance
- **Zero-downtime deploys** - Seamless updates

### **Combined Benefits**
```
Static Assets (Netlify CDN)     API Requests (Railway)
       ↓                              ↓
   < 100ms globally              < 200ms response
   99.99% uptime                 Auto-scaling
   Infinite bandwidth           $0 until traffic grows
```

---

## 🎯 **Migration Strategy**

### **Phase 1: Pure Netlify (Week 1-2)**
```bash
# Deploy static site
npm run build:netlify
netlify deploy --prod

# Setup forms
- Convert contact forms to Netlify Forms
- Configure email notifications
- Test spam filtering
```

### **Phase 2: Enhanced Functions (Week 3-4)**
```bash
# Add Netlify Functions for advanced features
- Form validation and processing
- Email template system
- Basic analytics
- Newsletter signup
```

### **Phase 3: Railway Backend (Only if needed)**
```bash
# Setup Railway for complex features
railway login
railway init
railway up

# Connect to Netlify
- Add Railway API endpoints
- Configure CORS
- Setup environment variables
```

---

## 💡 **Content Management Options**

### **Option A: Netlify CMS (Git-Based)**
```yaml
# admin/config.yml
backend:
  name: git-gateway
  branch: main

media_folder: "public/images"
public_folder: "/images"

collections:
  - name: "pages"
    label: "Pages"
    folder: "content/pages"
    create: true
    fields:
      - {label: "Title", name: "title", widget: "string"}
      - {label: "Body", name: "body", widget: "markdown"}
```

### **Option B: Forestry/TinaCMS Integration**
```typescript
// For non-technical editors
export default function AdminPage() {
  return (
    <TinaCMS>
      <ContentEditor />
    </TinaCMS>
  );
}
```

---

## 📋 **Final Cost Breakdown**

### **Free Tier (Recommended)**
| Service | Limits | Cost |
|---------|--------|------|
| **Netlify** | 100GB bandwidth, 300 build minutes | $0 |
| **Railway** | $5 USD credit/month | $0 |
| **Cloudflare** | Unlimited bandwidth, basic security | $0 |
| **Domain** | .com domain | ~$15 CAD/year |
| **Total** | | **$1.25 CAD/month** |

### **Growth Path**
- **0-10k visitors/month**: Free tier sufficient
- **10k-100k visitors/month**: Netlify Pro ($19 USD) + Railway Hobby ($5 USD) = ~$32 CAD
- **100k+ visitors/month**: Enterprise solutions

---

## ✅ **Why Netlify + Railway is Perfect**

### **Netlify Advantages**
✅ **Static site optimization** - Perfect for Next.js  
✅ **Built-in forms** - No external dependencies  
✅ **Instant deploys** - Git push = live site  
✅ **Branch previews** - Test before going live  
✅ **Built-in A/B testing** - Optimize conversions  

### **Railway Advantages**  
✅ **$5 free credit/month** - Covers small APIs  
✅ **Auto-deploy from Git** - Simple as Netlify  
✅ **Built-in databases** - PostgreSQL, Redis included  
✅ **Canadian-friendly** - Good latency and support  

### **Combined Power**
- **Start with $0** - Grow as needed
- **No vendor lock-in** - Standard technologies
- **Canadian-friendly** - Both services work well in Canada
- **Future-proof** - Scale to any size

**This stack gives you Fortune 500 performance at startup costs, with a clear path to scale as Cedar Ridge grows! 🏕️**
