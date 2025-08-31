/**
 * Data retention and privacy management for Cedar Ridge
 * Implements automated data purging and compliance with privacy regulations
 */

// Data retention policies
export const RETENTION_POLICIES = {
  // Form submissions
  contactForms: {
    retentionDays: 365,
    description: 'Contact form submissions',
    autoDelete: true,
    requiresConsent: true
  },
  
  // Program inquiries
  programInquiries: {
    retentionDays: 730, // 2 years for follow-up
    description: 'Program inquiry forms',
    autoDelete: true,
    requiresConsent: true
  },
  
  // Newsletter subscriptions
  newsletterSubscriptions: {
    retentionDays: null, // Until unsubscribed
    description: 'Newsletter email addresses',
    autoDelete: false,
    requiresConsent: true
  },
  
  // Analytics data
  analyticsData: {
    retentionDays: 1095, // 3 years
    description: 'Anonymized usage analytics',
    autoDelete: true,
    requiresConsent: false // Anonymized data
  },
  
  // Security logs
  securityLogs: {
    retentionDays: 1095, // 3 years for security audit
    description: 'Security and access logs',
    autoDelete: true,
    requiresConsent: false // Security requirement
  },
  
  // Spam attempts
  spamLogs: {
    retentionDays: 90, // 3 months
    description: 'Spam attempt logs for analysis',
    autoDelete: true,
    requiresConsent: false
  }
} as const;

type DataType = keyof typeof RETENTION_POLICIES;

/**
 * Calculate expiration date for data
 */
export function calculateExpirationDate(dataType: DataType, createdAt: Date): Date | null {
  const policy = RETENTION_POLICIES[dataType];
  
  if (!policy.retentionDays) {
    return null; // No expiration
  }
  
  const expirationDate = new Date(createdAt);
  expirationDate.setDate(expirationDate.getDate() + policy.retentionDays);
  
  return expirationDate;
}

/**
 * Check if data should be deleted
 */
export function shouldDeleteData(dataType: DataType, createdAt: Date): boolean {
  const policy = RETENTION_POLICIES[dataType];
  
  if (!policy.autoDelete || !policy.retentionDays) {
    return false;
  }
  
  const expirationDate = calculateExpirationDate(dataType, createdAt);
  if (!expirationDate) {
    return false;
  }
  
  return new Date() > expirationDate;
}

/**
 * Data anonymization utilities
 */
export function anonymizePersonalData(data: Record<string, any>): Record<string, any> {
  const anonymized = { ...data };
  
  // Remove or hash personal identifiers
  if (anonymized.email) {
    anonymized.email = hashEmail(anonymized.email);
  }
  
  if (anonymized.phone) {
    anonymized.phone = anonymized.phone.replace(/\d/g, 'X');
  }
  
  if (anonymized.name) {
    anonymized.name = anonymized.name.charAt(0) + '*'.repeat(anonymized.name.length - 1);
  }
  
  // Remove sensitive content but keep metadata
  if (anonymized.message) {
    anonymized.messageLength = anonymized.message.length;
    anonymized.messageWordCount = anonymized.message.split(' ').length;
    delete anonymized.message;
  }
  
  // Keep only necessary fields for analytics
  const allowedFields = [
    'id', 'createdAt', 'type', 'source', 'userAgent', 'country', 'referrer',
    'messageLength', 'messageWordCount', 'spamScore', 'riskLevel'
  ];
  
  return Object.fromEntries(
    Object.entries(anonymized).filter(([key]) => allowedFields.includes(key))
  );
}

/**
 * Hash email for analytics while preserving domain
 */
function hashEmail(email: string): string {
  const [localPart, domain] = email.split('@');
  
  // Simple hash (use proper crypto in production)
  const hash = Array.from(localPart)
    .reduce((acc, char) => acc + char.charCodeAt(0), 0)
    .toString(36);
  
  return `${hash}@${domain}`;
}

/**
 * Automated data cleanup service
 */
export class DataRetentionService {
  private static instance: DataRetentionService;
  
  static getInstance(): DataRetentionService {
    if (!DataRetentionService.instance) {
      DataRetentionService.instance = new DataRetentionService();
    }
    return DataRetentionService.instance;
  }
  
  /**
   * Run data cleanup for all data types
   */
  async runCleanup(): Promise<{
    processed: number;
    deleted: number;
    anonymized: number;
    errors: string[];
  }> {
    console.log('🧹 Starting data retention cleanup...');
    
    let processed = 0;
    let deleted = 0;
    let anonymized = 0;
    const errors: string[] = [];
    
    try {
      // Clean up each data type
      for (const dataType of Object.keys(RETENTION_POLICIES) as DataType[]) {
        try {
          const result = await this.cleanupDataType(dataType);
          processed += result.processed;
          deleted += result.deleted;
          anonymized += result.anonymized;
        } catch (error) {
          const errorMsg = `Failed to cleanup ${dataType}: ${error instanceof Error ? error.message : 'Unknown error'}`;
          errors.push(errorMsg);
          console.error(errorMsg);
        }
      }
      
      console.log(`✅ Data cleanup completed: ${deleted} deleted, ${anonymized} anonymized`);
      
    } catch (error) {
      const errorMsg = `Data cleanup failed: ${error instanceof Error ? error.message : 'Unknown error'}`;
      errors.push(errorMsg);
      console.error(errorMsg);
    }
    
    return { processed, deleted, anonymized, errors };
  }
  
  /**
   * Clean up specific data type
   */
  private async cleanupDataType(dataType: DataType): Promise<{
    processed: number;
    deleted: number;
    anonymized: number;
  }> {
    const policy = RETENTION_POLICIES[dataType];
    
    if (!policy.autoDelete) {
      return { processed: 0, deleted: 0, anonymized: 0 };
    }
    
    // Get expired records (this would integrate with your database)
    const expiredRecords = await this.getExpiredRecords(dataType);
    
    let deleted = 0;
    let anonymized = 0;
    
    for (const record of expiredRecords) {
      try {
        if (this.shouldAnonymizeInsteadOfDelete(dataType)) {
          // Anonymize data for analytics
          const anonymizedData = anonymizePersonalData(record);
          await this.updateRecord(record.id, anonymizedData);
          anonymized++;
        } else {
          // Delete completely
          await this.deleteRecord(record.id);
          deleted++;
        }
      } catch (error) {
        console.error(`Failed to process record ${record.id}:`, error);
      }
    }
    
    return {
      processed: expiredRecords.length,
      deleted,
      anonymized
    };
  }
  
  /**
   * Determine if data should be anonymized instead of deleted
   */
  private shouldAnonymizeInsteadOfDelete(dataType: DataType): boolean {
    // Keep anonymized data for analytics purposes
    return ['contactForms', 'programInquiries'].includes(dataType);
  }
  
  /**
   * Get expired records from database
   */
  private async getExpiredRecords(dataType: DataType): Promise<Array<{ id: string; createdAt: Date; [key: string]: any }>> {
    const policy = RETENTION_POLICIES[dataType];
    
    if (!policy.retentionDays) {
      return [];
    }
    
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - policy.retentionDays);
    
    // This would integrate with your actual database
    // Example with Supabase:
    /*
    const { data, error } = await supabase
      .from(getTableName(dataType))
      .select('*')
      .lt('created_at', cutoffDate.toISOString())
      .eq('anonymized', false);
    
    if (error) throw error;
    return data || [];
    */
    
    // Placeholder implementation
    console.log(`Would fetch expired ${dataType} records older than ${cutoffDate.toISOString()}`);
    return [];
  }
  
  /**
   * Update record with anonymized data
   */
  private async updateRecord(id: string, anonymizedData: Record<string, any>): Promise<void> {
    // This would update your actual database
    console.log(`Would anonymize record ${id}:`, Object.keys(anonymizedData));
  }
  
  /**
   * Delete record permanently
   */
  private async deleteRecord(id: string): Promise<void> {
    // This would delete from your actual database
    console.log(`Would delete record ${id}`);
  }
}

/**
 * Generate data retention report
 */
export async function generateDataRetentionReport(): Promise<{
  summary: Record<DataType, {
    totalRecords: number;
    expiredRecords: number;
    anonymizedRecords: number;
    nextCleanupDate: string;
  }>;
  overallCompliance: {
    compliantTypes: number;
    totalTypes: number;
    compliancePercentage: number;
  };
}> {
  const summary = {} as any;
  
  for (const dataType of Object.keys(RETENTION_POLICIES) as DataType[]) {
    const policy = RETENTION_POLICIES[dataType];
    
    // This would query your actual database for counts
    summary[dataType] = {
      totalRecords: 0, // Would count from database
      expiredRecords: 0, // Would count expired from database
      anonymizedRecords: 0, // Would count anonymized from database
      nextCleanupDate: policy.retentionDays ? 
        new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() : // Tomorrow
        'N/A'
    };
  }
  
  const dataTypes = Object.keys(RETENTION_POLICIES) as DataType[];
  const compliantTypes = dataTypes.filter(type => 
    RETENTION_POLICIES[type].autoDelete || !RETENTION_POLICIES[type].retentionDays
  ).length;
  
  return {
    summary,
    overallCompliance: {
      compliantTypes,
      totalTypes: dataTypes.length,
      compliancePercentage: Math.round((compliantTypes / dataTypes.length) * 100)
    }
  };
}

/**
 * User data export (GDPR compliance)
 */
export async function exportUserData(email: string): Promise<{
  data: Record<string, any[]>;
  exportedAt: string;
  totalRecords: number;
}> {
  const exportData: Record<string, any[]> = {};
  let totalRecords = 0;
  
  // This would query all tables for user data
  for (const dataType of Object.keys(RETENTION_POLICIES) as DataType[]) {
    // Example query (would be actual database query)
    const userRecords: any[] = []; // await queryUserData(dataType, email);
    
    if (userRecords.length > 0) {
      exportData[dataType] = userRecords;
      totalRecords += userRecords.length;
    }
  }
  
  return {
    data: exportData,
    exportedAt: new Date().toISOString(),
    totalRecords
  };
}

/**
 * User data deletion (GDPR compliance)
 */
export async function deleteUserData(email: string, reason: string = 'User request'): Promise<{
  deletedRecords: Record<string, number>;
  totalDeleted: number;
  errors: string[];
}> {
  const deletedRecords: Record<string, number> = {};
  const errors: string[] = [];
  let totalDeleted = 0;
  
  for (const dataType of Object.keys(RETENTION_POLICIES) as DataType[]) {
    try {
      // This would delete user data from actual database
      const deleted = 0; // await deleteUserDataByType(dataType, email);
      
      deletedRecords[dataType] = deleted;
      totalDeleted += deleted;
      
      console.log(`Deleted ${deleted} ${dataType} records for ${email}`);
    } catch (error) {
      const errorMsg = `Failed to delete ${dataType} for ${email}: ${error instanceof Error ? error.message : 'Unknown error'}`;
      errors.push(errorMsg);
    }
  }
  
  // Log deletion for audit trail
  console.log(`🗑️ User data deletion completed for ${email}: ${totalDeleted} records deleted, reason: ${reason}`);
  
  return { deletedRecords, totalDeleted, errors };
}

/**
 * Schedule automated cleanup (would run as cron job)
 */
export function scheduleDataCleanup() {
  if (typeof window !== 'undefined') {
    console.warn('Data cleanup should only run on server');
    return;
  }
  
  // Run cleanup daily at 2 AM
  const runCleanup = async () => {
    try {
      const service = DataRetentionService.getInstance();
      const result = await service.runCleanup();
      
      console.log('📊 Daily cleanup results:', result);
      
      // Send notification if there were errors
      if (result.errors.length > 0) {
        // TODO: Send alert to administrators
        console.error('Data cleanup had errors:', result.errors);
      }
    } catch (error) {
      console.error('Failed to run scheduled cleanup:', error);
    }
  };
  
  // Schedule next run (in a real implementation, use a proper cron job or task scheduler)
  const msUntil2AM = getMillisecondsUntil2AM();
  setTimeout(() => {
    runCleanup();
    // Then run every 24 hours
    setInterval(runCleanup, 24 * 60 * 60 * 1000);
  }, msUntil2AM);
  
  console.log(`📅 Data cleanup scheduled to run at 2 AM (${msUntil2AM}ms from now)`);
}

function getMillisecondsUntil2AM(): number {
  const now = new Date();
  const tomorrow2AM = new Date();
  tomorrow2AM.setHours(2, 0, 0, 0);
  
  if (now.getHours() >= 2) {
    tomorrow2AM.setDate(tomorrow2AM.getDate() + 1);
  }
  
  return tomorrow2AM.getTime() - now.getTime();
}
