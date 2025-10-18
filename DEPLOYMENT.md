# Deploying MCP Timezone Server to Google Cloud Run

This guide walks you through deploying your MCP (Model Context Protocol) server to Google Cloud Run, making it accessible over HTTPS.

## ⚡ Quick Start (TL;DR)

If you already have a Google Cloud project configured:

```bash
# 1. Set your project
gcloud config set project YOUR_PROJECT_ID

# 2. Enable APIs and create Artifact Registry
gcloud services enable cloudbuild.googleapis.com run.googleapis.com artifactregistry.googleapis.com
gcloud artifacts repositories create mcp-docker-repo --repository-format=docker --location=europe-west2

# 3. Grant permissions (see "Service Account Permissions" section below for details)

# 4. Deploy
gcloud builds submit --config cloudbuild.yaml

# 5. Get your service URL
gcloud run services describe mcp-timezone-server --region europe-west2 --format='value(status.url)'
```

**Important**: See the "Service Account Permissions" section below for required IAM permissions, or you'll encounter permission errors.

---

## Prerequisites

1. **Google Cloud Account** with billing enabled
2. **gcloud CLI** installed and configured
   ```bash
   # Install gcloud CLI (if not already installed)
   # Visit: https://cloud.google.com/sdk/docs/install

   # Initialize and authenticate
   gcloud init
   gcloud auth login
   ```

3. **Project Setup**
   ```bash
   # Create a new project (or use existing)
   gcloud projects create YOUR_PROJECT_ID --name="MCP Timezone Server"

   # Set the project
   gcloud config set project YOUR_PROJECT_ID

   # Enable required APIs (IMPORTANT: Use Artifact Registry, not deprecated Container Registry)
   gcloud services enable cloudbuild.googleapis.com
   gcloud services enable run.googleapis.com
   gcloud services enable artifactregistry.googleapis.com
   gcloud services enable storage-api.googleapis.com

   # Create Artifact Registry repository (replace region as needed)
   gcloud artifacts repositories create mcp-docker-repo \
     --repository-format=docker \
     --location=europe-west2 \
     --description="Docker repository for MCP server"
   ```

4. **Service Account Permissions**

   Cloud Build needs proper permissions to deploy. Get your project number first:

   ```bash
   # Get project number
   PROJECT_NUMBER=$(gcloud projects describe YOUR_PROJECT_ID --format="value(projectNumber)")
   echo "Project Number: $PROJECT_NUMBER"
   ```

   Then grant the necessary permissions:

   ```bash
   # Grant Artifact Registry write permission
   gcloud projects add-iam-policy-binding YOUR_PROJECT_ID \
     --member="serviceAccount:${PROJECT_NUMBER}-compute@developer.gserviceaccount.com" \
     --role="roles/artifactregistry.writer"

   # Grant Cloud Run admin permission
   gcloud projects add-iam-policy-binding YOUR_PROJECT_ID \
     --member="serviceAccount:${PROJECT_NUMBER}-compute@developer.gserviceaccount.com" \
     --role="roles/run.admin"

   # Grant Storage admin permission
   gcloud projects add-iam-policy-binding YOUR_PROJECT_ID \
     --member="serviceAccount:${PROJECT_NUMBER}-compute@developer.gserviceaccount.com" \
     --role="roles/storage.admin"

   # Grant logging permission (optional, for better logs)
   gcloud projects add-iam-policy-binding YOUR_PROJECT_ID \
     --member="serviceAccount:${PROJECT_NUMBER}-compute@developer.gserviceaccount.com" \
     --role="roles/logging.logWriter"

   # Allow service account to act as itself
   gcloud iam service-accounts add-iam-policy-binding \
     ${PROJECT_NUMBER}-compute@developer.gserviceaccount.com \
     --member="serviceAccount:${PROJECT_NUMBER}-compute@developer.gserviceaccount.com" \
     --role="roles/iam.serviceAccountUser" \
     --project=YOUR_PROJECT_ID

   # Grant permissions to Artifact Registry repository
   gcloud artifacts repositories add-iam-policy-binding mcp-docker-repo \
     --location=europe-west2 \
     --member="serviceAccount:${PROJECT_NUMBER}@cloudbuild.gserviceaccount.com" \
     --role="roles/artifactregistry.writer"
   ```

   **Note**: These permissions are required because Cloud Build uses service accounts to interact with Google Cloud services. Without these, your deployment will fail with permission errors.

## Deployment Methods

### Method 1: Automated Deployment with Cloud Build (Recommended)

This method uses the provided `cloudbuild.yaml` file to automate the entire build and deployment process.

```bash
# Deploy from your project directory
gcloud builds submit --config cloudbuild.yaml

# The deployment will:
# 1. Build the Docker image in the cloud
# 2. Push to Google Artifact Registry (europe-west2)
# 3. Deploy to Cloud Run (europe-west2)
# 4. Return the HTTPS service URL
```

**First-time deployment?** Make sure you've:
- Created the Artifact Registry repository (see Prerequisites)
- Granted service account permissions (see Prerequisites)
- Otherwise you'll encounter permission errors!

**Customize deployment settings** by editing `cloudbuild.yaml`:
- `--region`: Change deployment region (e.g., `us-east1`, `europe-west1`)
- `--memory`: Adjust memory allocation (e.g., `256Mi`, `1Gi`)
- `--cpu`: Set CPU allocation (e.g., `1`, `2`, `4`)
- `--min-instances`: Minimum number of instances (0 for scale-to-zero)
- `--max-instances`: Maximum number of instances
- `--allow-unauthenticated`: Set to allow public access (remove for private)

### Method 2: Manual Deployment

Step-by-step manual deployment for more control:

#### Step 1: Build the Docker Image

```bash
# Build the image locally
docker build -t europe-west2-docker.pkg.dev/YOUR_PROJECT_ID/mcp-docker-repo/mcp-timezone-server:latest .

# Test locally (optional but recommended!)
docker run -p 8080:8080 -e PORT=8080 europe-west2-docker.pkg.dev/YOUR_PROJECT_ID/mcp-docker-repo/mcp-timezone-server:latest

# In another terminal, verify it works
curl http://localhost:8080/health
```

#### Step 2: Push to Artifact Registry

```bash
# Configure Docker to authenticate with Artifact Registry
gcloud auth configure-docker europe-west2-docker.pkg.dev

# Push the image
docker push europe-west2-docker.pkg.dev/YOUR_PROJECT_ID/mcp-docker-repo/mcp-timezone-server:latest
```

#### Step 3: Deploy to Cloud Run

```bash
gcloud run deploy mcp-timezone-server \
  --image europe-west2-docker.pkg.dev/YOUR_PROJECT_ID/mcp-docker-repo/mcp-timezone-server:latest \
  --region europe-west2 \
  --platform managed \
  --allow-unauthenticated \
  --port 8080 \
  --memory 512Mi \
  --cpu 1 \
  --min-instances 0 \
  --max-instances 10 \
  --timeout 300
```

## After Deployment

### Get Your Service URL

```bash
# Get the service URL
gcloud run services describe mcp-timezone-server \
  --region europe-west2 \
  --format 'value(status.url)'

# Example output: https://mcp-timezone-server-xxxxx-nw.a.run.app
```

### Test Your Deployment

```bash
# Save the URL to a variable
SERVICE_URL=$(gcloud run services describe mcp-timezone-server --region europe-west2 --format 'value(status.url)')

# Health check
curl $SERVICE_URL/health

# Get service info (shows endpoints and tools)
curl $SERVICE_URL/ | jq .

# Test SSE endpoint URL (copy this for Claude Desktop)
echo "$SERVICE_URL/sse"
```

### Configure Claude Desktop

1. Open Claude Desktop
2. Go to **Settings** → **Connectors** → **Add Custom Connector**
3. Enter your Cloud Run URL with `/sse` path:
   ```
   https://YOUR_SERVICE_URL/sse
   ```
4. Save and test the connection

## Environment Variables (Optional)

To set environment variables:

```bash
gcloud run services update mcp-timezone-server \
  --region europe-west2 \
  --set-env-vars "NODE_ENV=production,LOG_LEVEL=info"
```

## Monitoring and Logs

### View Logs

```bash
# REAL-TIME TAILING (recommended) - Stream logs as they happen
gcloud beta run services logs tail mcp-timezone-server \
  --region europe-west2

# Alternative: Tail with alpha logging (requires grpcio Python package)
CLOUDSDK_PYTHON_SITEPACKAGES=1 \
gcloud alpha logging tail "resource.type=cloud_run_revision AND resource.labels.service_name=mcp-timezone-server" \
  --format="table(timestamp,severity,textPayload)"

# View recent logs (default: last 24 hours)
gcloud run services logs read mcp-timezone-server \
  --region europe-west2 \
  --limit 50

# View logs from the last hour
gcloud run services logs read mcp-timezone-server \
  --region europe-west2 \
  --limit 100 \
  --freshness=1h

# Filter for errors only
gcloud run services logs read mcp-timezone-server \
  --region europe-west2 \
  --limit 100 \
  --log-filter="severity>=ERROR"

# Use gcloud logging read for more control
gcloud logging read "resource.type=cloud_run_revision AND resource.labels.service_name=mcp-timezone-server" \
  --limit=50 \
  --format="table(timestamp,severity,textPayload)" \
  --freshness=1h

# Watch logs continuously (poll every 5 seconds) - fallback if beta not available
watch -n 5 'gcloud run services logs read mcp-timezone-server --region europe-west2 --limit 10'
```

**Note**: The `beta` and `alpha` tail commands require additional components:

```bash
# Install beta components (may require sudo/admin access)
gcloud components install beta

# For alpha logging tail, you also need grpcio Python package:
pip3 install grpcio
export CLOUDSDK_PYTHON_SITEPACKAGES=1
```

If you don't have permissions to install beta components or prefer a simpler solution, use the `watch` command approach above, which works with the standard gcloud CLI.

### View Metrics

```bash
# View metrics in Cloud Console
# Visit: https://console.cloud.google.com/run/detail/europe-west2/mcp-timezone-server

# Or open it directly
echo "https://console.cloud.google.com/run/detail/europe-west2/mcp-timezone-server?project=$(gcloud config get-value project)"
```

Or visit: [Cloud Run Console](https://console.cloud.google.com/run)

## Security Considerations

### Option 1: Public Access (Current Setup)

The service is publicly accessible. Anyone can use the MCP tools.

### Option 2: Authenticated Access

Remove `--allow-unauthenticated` flag and require authentication:

```bash
gcloud run deploy mcp-timezone-server \
  --image europe-west2-docker.pkg.dev/YOUR_PROJECT_ID/mcp-docker-repo/mcp-timezone-server:latest \
  --region europe-west2 \
  --platform managed \
  --no-allow-unauthenticated \
  --port 8080
```

Then configure authentication in Claude Desktop with a service account key.

**Note**: Authenticated Cloud Run services require:
- Service account with proper IAM roles
- Authentication token in requests
- More complex client configuration

### Option 3: VPC or Identity-Aware Proxy

For enterprise deployments, consider:
- [Cloud Run VPC connector](https://cloud.google.com/run/docs/configuring/connecting-vpc)
- [Identity-Aware Proxy (IAP)](https://cloud.google.com/iap/docs/enabling-cloud-run)

## Cost Optimization

Cloud Run pricing is based on:
- **CPU/Memory usage** (per 100ms)
- **Requests** (per million)
- **Networking** (egress)

### Tips to reduce costs:

1. **Scale to Zero**: Keep `--min-instances 0` for development
2. **Right-size resources**: Start with `512Mi` memory and `1` CPU
3. **Set request timeout**: Use `--timeout 300` (5 minutes max)
4. **Use regional deployment**: Avoid global load balancing unless needed

**Free Tier**: Cloud Run includes 2 million requests/month free.

## Updating Your Deployment

### Quick Update (using Cloud Build)

```bash
# Make your code changes, then:
gcloud builds submit --config cloudbuild.yaml

# That's it! Cloud Build will:
# 1. Build new image with unique tag (using BUILD_ID)
# 2. Push to Artifact Registry
# 3. Deploy to Cloud Run (zero-downtime)
# 4. Old version continues serving until new version is ready
```

### Manual Update

```bash
# Rebuild image
docker build -t europe-west2-docker.pkg.dev/YOUR_PROJECT_ID/mcp-docker-repo/mcp-timezone-server:latest .

# Test locally first (recommended!)
docker run -p 8080:8080 -e PORT=8080 europe-west2-docker.pkg.dev/YOUR_PROJECT_ID/mcp-docker-repo/mcp-timezone-server:latest

# Push to Artifact Registry
docker push europe-west2-docker.pkg.dev/YOUR_PROJECT_ID/mcp-docker-repo/mcp-timezone-server:latest

# Deploy new version (Cloud Run does rolling update automatically)
gcloud run deploy mcp-timezone-server \
  --image europe-west2-docker.pkg.dev/YOUR_PROJECT_ID/mcp-docker-repo/mcp-timezone-server:latest \
  --region europe-west2
```

## Troubleshooting

### Issue: Container Registry Deprecated Error

**Error**: `Container Registry is deprecated and shutting down`

**Solution**: Use Artifact Registry instead of Container Registry (gcr.io). The `cloudbuild.yaml` in this project is already configured to use Artifact Registry (`europe-west2-docker.pkg.dev`).

```bash
# Create Artifact Registry repository if not exists
gcloud artifacts repositories create mcp-docker-repo \
  --repository-format=docker \
  --location=europe-west2 \
  --description="Docker repository for MCP server"
```

### Issue: Permission Denied - uploadArtifacts

**Error**: `Permission "artifactregistry.repositories.uploadArtifacts" denied`

**Solution**: Grant the Cloud Build service account permission to write to Artifact Registry:

```bash
PROJECT_NUMBER=$(gcloud projects describe YOUR_PROJECT_ID --format="value(projectNumber)")

# Grant to compute service account
gcloud projects add-iam-policy-binding YOUR_PROJECT_ID \
  --member="serviceAccount:${PROJECT_NUMBER}-compute@developer.gserviceaccount.com" \
  --role="roles/artifactregistry.writer"

# Also grant to Cloud Build service account
gcloud artifacts repositories add-iam-policy-binding mcp-docker-repo \
  --location=europe-west2 \
  --member="serviceAccount:${PROJECT_NUMBER}@cloudbuild.gserviceaccount.com" \
  --role="roles/artifactregistry.writer"
```

### Issue: Permission Denied - run.services.get

**Error**: `Permission 'run.services.get' denied on resource`

**Solution**: Grant Cloud Run admin permissions to the service account:

```bash
PROJECT_NUMBER=$(gcloud projects describe YOUR_PROJECT_ID --format="value(projectNumber)")

gcloud projects add-iam-policy-binding YOUR_PROJECT_ID \
  --member="serviceAccount:${PROJECT_NUMBER}-compute@developer.gserviceaccount.com" \
  --role="roles/run.admin"

gcloud iam service-accounts add-iam-policy-binding \
  ${PROJECT_NUMBER}-compute@developer.gserviceaccount.com \
  --member="serviceAccount:${PROJECT_NUMBER}-compute@developer.gserviceaccount.com" \
  --role="roles/iam.serviceAccountUser" \
  --project=YOUR_PROJECT_ID
```

### Issue: Container fails to start - MODULE_NOT_FOUND

**Error**: `Cannot find module '/app/dist/src/mcp-http-main.js'`

**Solution**: The NestJS build output structure may vary. Check the actual build output:

```bash
# Build locally to verify
pnpm run build
ls -la dist/

# If files are in dist/ (not dist/src/), update Dockerfile CMD:
CMD ["node", "dist/mcp-http-main.js"]  # Not dist/src/mcp-http-main.js
```

This has already been fixed in the provided `Dockerfile`.

### Issue: Container fails health check / PORT binding

**Error**: `The user-provided container failed to start and listen on the port defined provided by the PORT=8080 environment variable`

**Solution**: Ensure your application reads the `PORT` environment variable:

```typescript
// CORRECT: Read PORT from environment
const PORT = parseInt(process.env.PORT || '8080', 10);

// WRONG: Hardcoded port
const PORT = 3001;
```

This has already been fixed in `src/mcp-http-main.ts`.

### Issue: URLs show http:// instead of https://

**Error**: Service returns `http://` URLs in responses instead of `https://`

**Solution**: Check the `x-forwarded-proto` header, as Cloud Run terminates SSL:

```typescript
// Check x-forwarded-proto for the actual external protocol
const protocol = req.get('x-forwarded-proto') || req.protocol;
const baseUrl = protocol + '://' + req.get('host');
```

This has already been fixed in `src/mcp-http-main.ts`.

### Issue: Cloud Build storage permission errors

**Error**: `does not have storage.objects.get access to the Google Cloud Storage object`

**Solution**: Grant storage access to the Cloud Build service account:

```bash
PROJECT_NUMBER=$(gcloud projects describe YOUR_PROJECT_ID --format="value(projectNumber)")

# Grant storage admin to compute service account
gcloud projects add-iam-policy-binding YOUR_PROJECT_ID \
  --member="serviceAccount:${PROJECT_NUMBER}-compute@developer.gserviceaccount.com" \
  --role="roles/storage.admin"

# Grant access to the Cloud Build bucket
gsutil iam ch serviceAccount:${PROJECT_NUMBER}@cloudbuild.gserviceaccount.com:objectAdmin \
  gs://YOUR_PROJECT_ID_cloudbuild
```

### Issue: Service returns 503

```bash
# Check if service is ready
gcloud run services describe mcp-timezone-server --region europe-west2

# Check logs for errors
gcloud run services logs read mcp-timezone-server --region europe-west2 --limit 100

# Increase memory or CPU if needed
gcloud run services update mcp-timezone-server \
  --region europe-west2 \
  --memory 1Gi \
  --cpu 2
```

### Issue: Slow cold starts

```bash
# Set minimum instances to 1 (keeps at least one instance warm)
gcloud run services update mcp-timezone-server \
  --region europe-west2 \
  --min-instances 1

# Note: This will increase costs as you'll always have 1 instance running
```

### Issue: View detailed build logs

```bash
# View logs for a specific build
gcloud builds log BUILD_ID --stream

# Or view in Cloud Logging
gcloud logging read "resource.type=build AND resource.labels.build_id=BUILD_ID" \
  --limit=100 \
  --format="value(textPayload)"

# View Cloud Run revision logs
gcloud logging read "resource.type=cloud_run_revision AND resource.labels.service_name=mcp-timezone-server" \
  --limit=50 \
  --format="value(textPayload,jsonPayload.message)"
```

## Cleanup

### Delete the service

```bash
# Delete Cloud Run service
gcloud run services delete mcp-timezone-server --region europe-west2

# Delete container images from Artifact Registry (optional)
gcloud artifacts docker images delete \
  europe-west2-docker.pkg.dev/YOUR_PROJECT_ID/mcp-docker-repo/mcp-timezone-server:latest

# Or delete entire repository
gcloud artifacts repositories delete mcp-docker-repo --location=europe-west2

# Clean up Cloud Build artifacts (optional)
gsutil -m rm -r gs://YOUR_PROJECT_ID_cloudbuild/
```

## Key Lessons Learned

This deployment guide incorporates real-world fixes and best practices learned during the initial deployment:

### 1. **Artifact Registry vs Container Registry**
- **Always use Artifact Registry** (`europe-west2-docker.pkg.dev`)
- Container Registry (`gcr.io`) is deprecated and will shut down
- The `cloudbuild.yaml` includes an authentication step for Artifact Registry

### 2. **Service Account Permissions are Critical**
- Cloud Build uses the compute service account by default
- You must explicitly grant permissions for: Artifact Registry, Cloud Run, Storage, and Logging
- Missing permissions cause cryptic error messages - see Troubleshooting section

### 3. **NestJS Build Output Structure**
- NestJS build output is in `dist/` not `dist/src/` when built in Docker
- Dockerfile CMD must use `dist/mcp-http-main.js` (not `dist/src/`)
- Always test your Docker build locally first: `docker build -t test . && docker run -p 8080:8080 -e PORT=8080 test`

### 4. **Cloud Run PORT Environment Variable**
- Cloud Run injects the `PORT` environment variable (usually 8080)
- Your app **must** read `process.env.PORT` - hardcoded ports won't work
- The server won't start if it doesn't listen on the correct port

### 5. **HTTPS URL Detection**
- Cloud Run terminates SSL, so `req.protocol` returns `http`
- Check `req.get('x-forwarded-proto')` to get the external protocol (`https`)
- This ensures API responses show correct `https://` URLs

### 6. **dockerignore Configuration**
- **Do NOT exclude** `pnpm-lock.yaml` or `package.json` - they're needed for builds
- **Do exclude**: `node_modules/`, `dist/`, `.git/`, test files, and documentation
- Missing lock files cause dependency version mismatches

### 7. **Build vs Runtime Dependencies**
- Use multi-stage Docker builds to keep production image small
- Install all dependencies in builder stage
- Install only production dependencies (`--prod`) in runtime stage
- `reflect-metadata` and other TypeScript decorators must be in `dependencies`, not `devDependencies`

### 8. **Debugging Failed Deployments**
```bash
# View Cloud Build logs
gcloud logging read "resource.type=build AND resource.labels.build_id=BUILD_ID" --limit=100

# View Cloud Run revision logs (when container fails to start)
gcloud logging read "resource.type=cloud_run_revision AND resource.labels.service_name=SERVICE_NAME" --limit=50

# Test container locally before deploying
docker run -p 8080:8080 -e PORT=8080 IMAGE_NAME
```

### 9. **Region Consistency**
- Keep everything in the same region (Artifact Registry, Cloud Run)
- We use `europe-west2` (London) throughout this setup
- Cross-region pulls work but are slower and more expensive

### 10. **Zero Downtime Deployments**
- Cloud Run automatically does rolling updates
- Old version keeps serving traffic until new version is ready
- Set `--min-instances 1` for production to eliminate cold starts (costs more)

## Additional Resources

- [Cloud Run Documentation](https://cloud.google.com/run/docs)
- [Cloud Build Documentation](https://cloud.google.com/build/docs)
- [Artifact Registry Documentation](https://cloud.google.com/artifact-registry/docs)
- [MCP Protocol Specification](https://modelcontextprotocol.io/)
- [Pricing Calculator](https://cloud.google.com/products/calculator)
- [NestJS Docker Best Practices](https://docs.nestjs.com/recipes/docker)

## Support

For issues specific to:
- **Google Cloud Run**: [Cloud Run Support](https://cloud.google.com/run/docs/support)
- **MCP Protocol**: [MCP GitHub](https://github.com/modelcontextprotocol)
- **This Project**: Create an issue in your repository

---

**Note**: Replace `YOUR_PROJECT_ID` and `YOUR_SERVICE_URL` with your actual Google Cloud project ID and deployed service URL throughout this guide.
