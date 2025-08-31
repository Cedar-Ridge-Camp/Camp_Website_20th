# Cedar Ridge 20th Anniversary - Budget-Optimized Tech Stack
**Target: Under $20 CAD/month (~$15 USD/month)**

## 💰 **Revised Cost Structure**

### **Option A: Git-Based CMS (Recommended for Budget)**
| Service | Cost (CAD) | Purpose |
|---------|------------|---------|
| **Vercel Pro** | $0 (Free tier sufficient) | Hosting + Edge Functions |
| **Resend** | $0 (3k emails/month free) | Transactional emails |
| **Cloudflare** | $0 (Free tier) | CDN + Security |
| **GitHub** | $0 (Public repo) | Git-based CMS |
| **Total** | **$0/month** | Full functionality |

### **Option B: Hybrid with Sanity (Stretch Budget)**
| Service | Cost (CAD) | Purpose |
|---------|------------|---------|
| **Sanity.io** | $0 (Free: 10k docs, 5GB) | Limited CMS |
| **Vercel** | $0 (Free tier) | Hosting |
| **Resend** | $0 (Free tier) | Email |
| **Upgrade buffer** | $20 | For traffic spikes |
| **Total** | **$0-20/month** | Scalable solution |

---

## 🎯 **Recommended Solution: Git-Based CMS**

### **Why This Works for Cedar Ridge**
- **Content updates are rare** - Annual or seasonal changes
- **Technical team available** - Git workflow manageable
- **Performance first** - Static generation = fastest possible
- **Zero vendor lock-in** - Complete control over content
- **Infinite scalability** - Serverless handles any traffic

### **Content Management Strategy**

#### **Static Content (Git + MDX)**
```
content/
├── pages/
│   ├── about.mdx           # About us page
│   ├── history.mdx         # 20-year timeline
│   ├── programs.mdx        # Program descriptions
│   └── contact.mdx         # Contact information
├── announcements/
│   ├── 2024-registration.mdx
│   └── winter-schedule.mdx
├── staff/
│   ├── director.mdx
│   ├── counselors.mdx
│   └── volunteers.mdx
└── gallery/
    ├── summer-2023.mdx
    ├── winter-2023.mdx
    └── facilities.mdx
```

#### **Simple Content Updates**
```markdown
---
title: "Summer 2024 Programs"
updated: "2024-01-15"
featured: true
---

# Summer 2024 Registration Now Open!

Our **20th Anniversary** summer programs feature:
- Extended adventure activities
- New wilderness survival course
- Special celebration events

[Register Now](/register)
```

### **Image Management (Cost-Free)**
```typescript
// Use next/image with local optimization
const images = {
  hero: '/images/hero/camp-overview.jpg',
  programs: '/images/programs/',
  gallery: '/images/gallery/2023/'
};

// Precompute responsive versions during build
export function generateStaticImages() {
  // Sharp processing during build time
  // No runtime costs
}
```

---

## 🔧 **Updated Technical Implementation**

### **Forms Solution: In-House Serverless**
```typescript
// app/api/contact/route.ts
export async function POST(request: Request) {
  const data = await request.json();
  
  // Validate with Zod
  const result = contactFormSchema.safeParse(data);
  if (!result.success) {
    return Response.json({ error: 'Invalid data' }, { status: 400 });
  }
  
  // Send email via Resend (free tier: 3k/month)
  await resend.emails.send({
    from: 'noreply@cedarridge.com',
    to: 'info@cedarridge.com',
    subject: `Contact Form: ${result.data.subject}`,
    html: generateEmailTemplate(result.data)
  });
  
  // Store in local JSON file or simple DB
  await storeSubmission(result.data);
  
  return Response.json({ success: true });
}
```

### **Image Optimization (Build-Time)**
```typescript
// scripts/optimize-images.js
import sharp from 'sharp';
import { glob } from 'glob';

export async function optimizeImages() {
  const images = await glob('public/images/**/*.{jpg,jpeg,png}');
  
  for (const image of images) {
    // Generate responsive versions
    await sharp(image)
      .resize(640, null, { withoutEnlargement: true })
      .webp({ quality: 85 })
      .toFile(image.replace(/\.[^.]+$/, '-640.webp'));
      
    await sharp(image)
      .resize(1024, null, { withoutEnlargement: true })
      .webp({ quality: 85 })
      .toFile(image.replace(/\.[^.]+$/, '-1024.webp'));
      
    await sharp(image)
      .resize(1920, null, { withoutEnlargement: true })
      .webp({ quality: 80 })
      .toFile(image.replace(/\.[^.]+$/, '-1920.webp'));
  }
}
```

### **Simple Admin Interface (Optional)**
```typescript
// app/admin/page.tsx (password protected)
export default function AdminPage() {
  return (
    <div className="max-w-4xl mx-auto p-8">
      <h1>Content Management</h1>
      
      {/* Simple form to edit MDX files */}
      <ContentEditor />
      
      {/* Image upload interface */}
      <ImageUpload />
      
      {/* Form submissions viewer */}
      <SubmissionsViewer />
    </div>
  );
}
```

---

## 📊 **Performance Maintained**

### **Static Generation Benefits**
- **LCP < 1s** - No CMS API calls
- **CLS = 0** - Pre-rendered everything  
- **Perfect caching** - CDN can cache forever
- **Lighthouse 100** - Static is always fastest

### **Build Process**
```json
{
  "scripts": {
    "prebuild": "npm run optimize-images && npm run generate-search-index",
    "build": "next build",
    "deploy": "npm run build && vercel --prod"
  }
}
```

---

## 📝 **Content Workflow**

### **For Technical Users**
1. Edit MDX files directly in GitHub
2. Commit changes
3. Automatic deployment via Vercel
4. Content live in ~2 minutes

### **For Non-Technical Users**
1. **GitHub Web Editor** - Edit files in browser
2. **Simple admin panel** - Basic CRUD interface
3. **Email workflow** - Send changes to technical team

### **Bulk Updates (Annual)**
```bash
# Update all program pricing
find content/programs -name "*.mdx" -exec sed -i 's/price: \$200/price: \$220/g' {} +

# Update dates
find content -name "*.mdx" -exec sed -i 's/2024/2025/g' {} +

# Deploy
git add . && git commit -m "Annual updates" && git push
```

---

## 🚀 **Migration Strategy**

### **Phase 1: Core Site (Week 1-2)**
```
✅ Static pages (About, History, Contact)
✅ Program information
✅ Basic gallery
✅ Contact forms
```

### **Phase 2: Enhanced Features (Week 3-4)**
```
✅ Image optimization
✅ Search functionality  
✅ Admin interface
✅ Performance monitoring
```

### **Phase 3: Content Population (Week 5-6)**
```
✅ Historical content migration
✅ Photo organization
✅ Staff profiles
✅ Program details
```

---

## 🔄 **Future Upgrade Path**

### **When Budget Allows ($20+ CAD/month)**
1. **Add Sanity.io** for dynamic content
2. **Upgrade to Vercel Pro** for advanced analytics
3. **Add Fathom Analytics** for privacy-focused tracking
4. **Custom domain email** via Google Workspace

### **Traffic Growth Handling**
- **Vercel Free**: 100GB bandwidth, 6000 serverless hours
- **Cloudflare Free**: Unlimited bandwidth
- **Scales automatically** without cost increases

---

## 📋 **Implementation Checklist**

### **Development Setup**
```bash
# Initialize project
npx create-next-app@latest cedar-ridge --typescript --tailwind --app

# Install dependencies  
npm install @next/mdx contentlayer next-contentlayer reading-time
npm install sharp zod resend

# Setup content structure
mkdir -p content/{pages,announcements,staff,gallery}
```

### **Deployment Setup**
```bash
# Connect to Vercel
vercel init

# Setup environment variables
vercel env add RESEND_API_KEY
vercel env add ADMIN_PASSWORD

# Deploy
vercel --prod
```

### **Content Migration**
1. Export existing content to MDX format
2. Optimize and organize images
3. Setup redirects for old URLs
4. Test all forms and functionality

---

## ✅ **Final Budget Breakdown**

| Component | Cost (CAD/month) | Notes |
|-----------|------------------|--------|
| **Hosting** | $0 | Vercel free tier (100GB bandwidth) |
| **CMS** | $0 | Git-based with MDX |
| **Email** | $0 | Resend free tier (3k emails) |
| **CDN** | $0 | Cloudflare free tier |
| **Images** | $0 | Self-hosted optimization |
| **Domain** | ~$15/year | .com domain |
| **SSL** | $0 | Included with Vercel |
| **Total** | **$1.25/month** | Well under $20 CAD budget! |

## 🎯 **Performance Targets Still Met**

✅ **95+ Lighthouse Score** - Static generation is optimal  
✅ **LCP < 1.8s** - Pre-rendered + optimized images  
✅ **Zero CLS** - No dynamic content loading  
✅ **Fortune 500 polish** - Same design system and components  
✅ **Rural connection friendly** - Aggressive caching + small bundles  

**This solution delivers premium performance at virtually zero cost while maintaining all the quality and functionality requirements for Cedar Ridge's 20th Anniversary celebration!** 🏕️

The trade-off is slightly more technical content management, but for a site that updates seasonally rather than daily, this is the perfect balance of cost, performance, and maintainability.
