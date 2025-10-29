import { supabase, DeliveryPersonDB, DeliveryDB, DeliveryTrackingDB } from '../lib/supabase';

// App-level interfaces
export interface DeliveryPerson {
  id: string;
  phoneNumber: string;
  name: string;
  vehicleType?: string;
  vehicleNumber?: string;
  isActive: boolean;
  isDeliveryPerson: boolean;
}

export interface Delivery {
  id: string;
  userId: string;
  deliveryPersonId: string;
  deliveryType: 'appointment' | 'product' | 'boarding';
  appointmentId?: string;
  boardingServiceId?: string;
  orderId?: string;
  petId?: string;
  pickupAddress: string;
  deliveryAddress: string;
  pickupVideoUrl?: string;
  dropoffVideoUrl?: string;
  pickupPhotos?: string[];
  dropoffPhotos?: string[];
  status: string;
  requestStatus?: string;
  requestedAt?: string;
  acceptedAt?: string;
  rejectedAt?: string;
  rejectionReason?: string;
  pickupTime?: string;
  dropoffTime?: string;
  currentLocation?: any;
  estimatedArrival?: string;
  specialInstructions?: string;
  // Related data
  customerName?: string;
  petName?: string;
  deliveryPersonName?: string;
}

export interface DeliveryTracking {
  id: string;
  deliveryId: string;
  status: string;
  location?: any;
  timestamp: string;
  notes?: string;
}

// Mapping functions
const mapDeliveryPersonFromDB = (deliveryPersonDB: DeliveryPersonDB): DeliveryPerson => ({
  id: deliveryPersonDB.id,
  phoneNumber: deliveryPersonDB.phone_number,
  name: deliveryPersonDB.name,
  vehicleType: deliveryPersonDB.vehicle_type,
  vehicleNumber: deliveryPersonDB.vehicle_number,
  isActive: deliveryPersonDB.is_active,
  isDeliveryPerson: deliveryPersonDB.is_delivery_person,
});

const mapDeliveryFromDB = (deliveryDB: DeliveryDB): Delivery => ({
  id: deliveryDB.id,
  userId: deliveryDB.user_id,
  deliveryPersonId: deliveryDB.delivery_person_id,
  deliveryType: deliveryDB.delivery_type,
  appointmentId: deliveryDB.appointment_id,
  boardingServiceId: deliveryDB.boarding_service_id,
  orderId: deliveryDB.order_id,
  petId: deliveryDB.pet_id,
  pickupAddress: deliveryDB.pickup_address,
  deliveryAddress: deliveryDB.delivery_address,
  pickupVideoUrl: deliveryDB.pickup_video_url,
  dropoffVideoUrl: deliveryDB.dropoff_video_url,
  status: deliveryDB.status,
  requestStatus: deliveryDB.request_status,
  requestedAt: deliveryDB.requested_at,
  acceptedAt: deliveryDB.accepted_at,
  rejectedAt: deliveryDB.rejected_at,
  rejectionReason: deliveryDB.rejection_reason,
  pickupTime: deliveryDB.pickup_time,
  dropoffTime: deliveryDB.dropoff_time,
  currentLocation: deliveryDB.current_location,
  estimatedArrival: deliveryDB.estimated_arrival,
  specialInstructions: deliveryDB.special_instructions,
});

const mapDeliveryTrackingFromDB = (trackingDB: DeliveryTrackingDB): DeliveryTracking => ({
  id: trackingDB.id,
  deliveryId: trackingDB.delivery_id,
  status: trackingDB.status,
  location: trackingDB.location,
  timestamp: trackingDB.timestamp,
  notes: trackingDB.notes,
});

// Service functions
export const deliveryService = {
  // Get delivery person by phone number
  async getDeliveryPersonByPhone(phoneNumber: string): Promise<DeliveryPerson | null> {
    try {
      console.log('🚚 Fetching delivery person by phone:', phoneNumber);
      
      const { data, error } = await supabase
        .from('delivery_personnel')
        .select('*')
        .eq('phone_number', phoneNumber)
        .eq('is_active', true);

      if (error) {
        console.error('❌ Error fetching delivery person:', error);
        return null;
      }

      if (!data || data.length === 0) {
        console.log('❌ No delivery person found');
        return null;
      }

      console.log('✅ Delivery person found:', data[0].name);
      return mapDeliveryPersonFromDB(data[0]);
    } catch (error) {
      console.error('❌ Error in getDeliveryPersonByPhone:', error);
      return null;
    }
  },

  // Get delivery requests (pending acceptance) for a delivery person
  async getDeliveryRequests(deliveryPersonId: string): Promise<Delivery[]> {
    try {
      console.log('🚚 Fetching delivery requests for:', deliveryPersonId);
      
      const { data, error } = await supabase
        .from('deliveries')
        .select(`
          *,
          users!inner(first_name, last_name),
          pets(name),
          appointments(
            clinics(name, address)
          ),
          boarding_services(
            boarding_institutions(name, address)
          )
        `)
        .eq('delivery_person_id', deliveryPersonId)
        .eq('request_status', 'pending')
        .order('requested_at', { ascending: false });

      if (error) {
        console.error('❌ Error fetching delivery requests:', error);
        return [];
      }

      console.log('✅ Found delivery requests:', data?.length || 0);
      
      return (data || []).map(delivery => {
        const mappedDelivery = mapDeliveryFromDB(delivery);
        // Add related data
        mappedDelivery.customerName = delivery.users ? 
          `${delivery.users.first_name || ''} ${delivery.users.last_name || ''}`.trim() || 'عميل' : 'عميل';
        mappedDelivery.petName = delivery.pets?.name || 'حيوان أليف';
        // Add clinic/boarding info from appointment or boarding service
        if (delivery.appointments?.clinics) {
          mappedDelivery.deliveryAddress = delivery.appointments.clinics.address;
        } else if (delivery.boarding_services?.boarding_institutions) {
          mappedDelivery.deliveryAddress = delivery.boarding_services.boarding_institutions.address;
        }
        return mappedDelivery;
      });
    } catch (error) {
      console.error('❌ Error in getDeliveryRequests:', error);
      return [];
    }
  },

  // Get assigned deliveries for a delivery person
  async getAssignedDeliveries(deliveryPersonId: string): Promise<Delivery[]> {
    try {
      console.log('🚚 Fetching assigned deliveries for:', deliveryPersonId);
      
      const { data, error } = await supabase
        .from('deliveries')
        .select(`
          *,
          users!inner(first_name, last_name),
          pets(name)
        `)
        .eq('delivery_person_id', deliveryPersonId)
        .in('status', ['assigned', 'pickup_scheduled', 'picked_up', 'in_transit'])
        .order('created_at', { ascending: false });

      if (error) {
        console.error('❌ Error fetching deliveries:', error);
        return [];
      }

      console.log('✅ Found deliveries:', data?.length || 0);
      
      return (data || []).map(delivery => {
        const mappedDelivery = mapDeliveryFromDB(delivery);
        // Add related data
        mappedDelivery.customerName = delivery.users ? 
          `${delivery.users.first_name || ''} ${delivery.users.last_name || ''}`.trim() || 'عميل' : 'عميل';
        mappedDelivery.petName = delivery.pets?.name || 'حيوان أليف';
        return mappedDelivery;
      });
    } catch (error) {
      console.error('❌ Error in getAssignedDeliveries:', error);
      return [];
    }
  },

  // Accept delivery request
  async acceptDelivery(deliveryId: string, deliveryPersonId: string): Promise<boolean> {
    try {
      console.log('🚚 Accepting delivery:', deliveryId, 'by person:', deliveryPersonId);
      
      const { error } = await supabase
        .from('deliveries')
        .update({
          request_status: 'accepted',
          status: 'assigned',
          delivery_person_id: deliveryPersonId,
          accepted_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq('id', deliveryId);

      if (error) {
        console.error('❌ Error accepting delivery:', error);
        return false;
      }

      // Add tracking record
      await this.addTrackingRecord(deliveryId, 'assigned', null, 'تم قبول طلب التوصيل');
      
      console.log('✅ Delivery accepted successfully');
      return true;
    } catch (error) {
      console.error('❌ Error in acceptDelivery:', error);
      return false;
    }
  },

  // Reject delivery request
  async rejectDelivery(deliveryId: string, deliveryPersonId: string, reason: string): Promise<boolean> {
    try {
      console.log('🚚 Rejecting delivery:', deliveryId, 'by person:', deliveryPersonId);
      
      const { error } = await supabase
        .from('deliveries')
        .update({
          request_status: 'rejected',
          status: 'cancelled',
          delivery_person_id: deliveryPersonId,
          rejected_at: new Date().toISOString(),
          rejection_reason: reason,
          updated_at: new Date().toISOString(),
        })
        .eq('id', deliveryId);

      if (error) {
        console.error('❌ Error rejecting delivery:', error);
        return false;
      }

      // Add tracking record
      await this.addTrackingRecord(deliveryId, 'cancelled', null, `تم رفض طلب التوصيل: ${reason}`);
      
      console.log('✅ Delivery rejected successfully');
      return true;
    } catch (error) {
      console.error('❌ Error in rejectDelivery:', error);
      return false;
    }
  },

  // Update delivery status
  async updateDeliveryStatus(deliveryId: string, status: string, notes?: string): Promise<boolean> {
    try {
      console.log('🚚 Updating delivery status:', deliveryId, 'to', status);
      
      const updateData: any = {
        status,
        updated_at: new Date().toISOString(),
      };

      // Add specific timestamps based on status
      if (status === 'picked_up') {
        updateData.pickup_time = new Date().toISOString();
      } else if (status === 'delivered') {
        updateData.dropoff_time = new Date().toISOString();
      }

      const { error } = await supabase
        .from('deliveries')
        .update(updateData)
        .eq('id', deliveryId);

      if (error) {
        console.error('❌ Error updating delivery status:', error);
        return false;
      }

      // Add tracking record
      await this.addTrackingRecord(deliveryId, status, null, notes);
      
      console.log('✅ Delivery status updated successfully');
      return true;
    } catch (error) {
      console.error('❌ Error in updateDeliveryStatus:', error);
      return false;
    }
  },

  // Upload pickup video
  async uploadPickupVideo(deliveryId: string, videoUri: string): Promise<string | null> {
    try {
      console.log('🚚 Uploading pickup video for delivery:', deliveryId);
      
      const fileName = `${deliveryId}_pickup_${Date.now()}.mp4`;
      const response = await fetch(videoUri);
      const blob = await response.blob();
      
      const { data, error } = await supabase.storage
        .from('delivery-videos')
        .upload(fileName, blob);

      if (error) {
        console.error('❌ Error uploading video:', error);
        return null;
      }

      const { data: urlData } = supabase.storage
        .from('delivery-videos')
        .getPublicUrl(fileName);

      // Update delivery record with video URL
      const { error: updateError } = await supabase
        .from('deliveries')
        .update({ pickup_video_url: urlData.publicUrl })
        .eq('id', deliveryId);

      if (updateError) {
        console.error('❌ Error updating delivery with video URL:', updateError);
        return null;
      }

      console.log('✅ Pickup video uploaded successfully');
      return urlData.publicUrl;
    } catch (error) {
      console.error('❌ Error in uploadPickupVideo:', error);
      return null;
    }
  },

  // Upload dropoff video
  async uploadDropoffVideo(deliveryId: string, videoUri: string): Promise<string | null> {
    try {
      console.log('🚚 Uploading dropoff video for delivery:', deliveryId);
      
      const fileName = `${deliveryId}_dropoff_${Date.now()}.mp4`;
      const response = await fetch(videoUri);
      const blob = await response.blob();
      
      const { data, error } = await supabase.storage
        .from('delivery-videos')
        .upload(fileName, blob);

      if (error) {
        console.error('❌ Error uploading video:', error);
        return null;
      }

      const { data: urlData } = supabase.storage
        .from('delivery-videos')
        .getPublicUrl(fileName);

      // Update delivery record with video URL
      const { error: updateError } = await supabase
        .from('deliveries')
        .update({ dropoff_video_url: urlData.publicUrl })
        .eq('id', deliveryId);

      if (updateError) {
        console.error('❌ Error updating delivery with video URL:', updateError);
        return null;
      }

      console.log('✅ Dropoff video uploaded successfully');
      return urlData.publicUrl;
    } catch (error) {
      console.error('❌ Error in uploadDropoffVideo:', error);
      return null;
    }
  },

  // Update delivery location
  async updateDeliveryLocation(deliveryId: string, location: any): Promise<boolean> {
    try {
      console.log('🚚 Updating delivery location:', deliveryId);
      
      const { error } = await supabase
        .from('deliveries')
        .update({ 
          current_location: location,
          updated_at: new Date().toISOString()
        })
        .eq('id', deliveryId);

      if (error) {
        console.error('❌ Error updating location:', error);
        return false;
      }

      // Add tracking record
      await this.addTrackingRecord(deliveryId, 'location_updated', location);
      
      console.log('✅ Delivery location updated successfully');
      return true;
    } catch (error) {
      console.error('❌ Error in updateDeliveryLocation:', error);
      return false;
    }
  },

  // Add tracking record
  async addTrackingRecord(deliveryId: string, status: string, location?: any, notes?: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('delivery_tracking')
        .insert({
          delivery_id: deliveryId,
          status,
          location,
          notes,
          timestamp: new Date().toISOString()
        });

      if (error) {
        console.error('❌ Error adding tracking record:', error);
        return false;
      }

      return true;
    } catch (error) {
      console.error('❌ Error in addTrackingRecord:', error);
      return false;
    }
  },

  // Get delivery details
  async getDeliveryDetails(deliveryId: string): Promise<Delivery | null> {
    try {
      console.log('🚚 Fetching delivery details:', deliveryId);
      
      const { data, error } = await supabase
        .from('deliveries')
        .select(`
          *,
          users!inner(first_name, last_name),
          pets(name),
          delivery_personnel(name)
        `)
        .eq('id', deliveryId)
        .single();

      if (error) {
        console.error('❌ Error fetching delivery details:', error);
        return null;
      }

      const mappedDelivery = mapDeliveryFromDB(data);
      // Add related data
      mappedDelivery.customerName = data.users ? 
        `${data.users.first_name || ''} ${data.users.last_name || ''}`.trim() || 'عميل' : 'عميل';
      mappedDelivery.petName = data.pets?.name || 'حيوان أليف';
      mappedDelivery.deliveryPersonName = data.delivery_personnel?.name || 'موظف التوصيل';
      
      console.log('✅ Delivery details fetched successfully');
      return mappedDelivery;
    } catch (error) {
      console.error('❌ Error in getDeliveryDetails:', error);
      return null;
    }
  },

  // Get delivery tracking history
  async getDeliveryTracking(deliveryId: string): Promise<DeliveryTracking[]> {
    try {
      console.log('🚚 Fetching delivery tracking for:', deliveryId);
      
      const { data, error } = await supabase
        .from('delivery_tracking')
        .select('*')
        .eq('delivery_id', deliveryId)
        .order('timestamp', { ascending: true });

      if (error) {
        console.error('❌ Error fetching tracking:', error);
        return [];
      }

      console.log('✅ Found tracking records:', data?.length || 0);
      return (data || []).map(mapDeliveryTrackingFromDB);
    } catch (error) {
      console.error('❌ Error in getDeliveryTracking:', error);
      return [];
    }
  },

  // Accept a delivery request
  async acceptDelivery(deliveryId: string, deliveryPersonId: string): Promise<boolean> {
    try {
      console.log('🚚 Accepting delivery:', deliveryId);
      
      const { data, error } = await supabase.rpc('accept_delivery', {
        delivery_id: deliveryId,
        delivery_person_id: deliveryPersonId
      });

      if (error) {
        console.error('❌ Error accepting delivery:', error);
        return false;
      }

      console.log('✅ Delivery accepted successfully');
      return true;
    } catch (error) {
      console.error('❌ Error in acceptDelivery:', error);
      return false;
    }
  },

  // Reject a delivery request
  async rejectDelivery(deliveryId: string, deliveryPersonId: string, reason?: string): Promise<boolean> {
    try {
      console.log('🚚 Rejecting delivery:', deliveryId, 'Reason:', reason);
      
      const { data, error } = await supabase.rpc('reject_delivery', {
        delivery_id: deliveryId,
        reason: reason || null
      });

      if (error) {
        console.error('❌ Error rejecting delivery:', error);
        return false;
      }

      console.log('✅ Delivery rejected successfully');
      return true;
    } catch (error) {
      console.error('❌ Error in rejectDelivery:', error);
      return false;
    }
  },

  // Upload video to Supabase storage
  async uploadVideo(file: File | Blob, fileName: string): Promise<string> {
    try {
      console.log('📹 Uploading video:', fileName);
      
      const { data, error } = await supabase.storage
        .from('delivery-videos')
        .upload(fileName, file, {
          cacheControl: '3600',
          upsert: false
        });
      
      if (error) {
        console.error('❌ Error uploading video:', error);
        throw error;
      }
      
      // Get public URL
      const { data: urlData } = supabase.storage
        .from('delivery-videos')
        .getPublicUrl(data.path);
      
      console.log('✅ Video uploaded successfully:', urlData.publicUrl);
      return urlData.publicUrl;
    } catch (error) {
      console.error('❌ Error in uploadVideo:', error);
      throw error;
    }
  },

  // Record video for delivery
  async recordVideo(
    deliveryId: string, 
    recordingType: 'pickup' | 'dropoff',
    videoUrl: string,
    duration?: number,
    fileSize?: number
  ): Promise<boolean> {
    try {
      console.log('📹 Recording video for delivery:', deliveryId, 'Type:', recordingType);
      
      const { data: deliveryPerson } = await supabase.auth.getUser();
      if (!deliveryPerson.user) {
        throw new Error('No authenticated user');
      }
      
      const { data, error } = await supabase
        .from('video_recordings')
        .insert({
          delivery_id: deliveryId,
          recording_type: recordingType,
          video_url: videoUrl,
          video_duration: duration,
          file_size: fileSize,
          recorded_by: deliveryPerson.user.id
        })
        .select()
        .single();
      
      if (error) {
        console.error('❌ Error recording video:', error);
        throw error;
      }
      
      console.log('✅ Video recorded successfully:', data.id);
      return true;
    } catch (error) {
      console.error('❌ Error in recordVideo:', error);
      throw error;
    }
  },

  // Get video recordings for a delivery
  async getVideoRecordings(deliveryId: string): Promise<any[]> {
    try {
      console.log('📹 Fetching video recordings for delivery:', deliveryId);
      
      const { data, error } = await supabase
        .from('video_recordings')
        .select('*')
        .eq('delivery_id', deliveryId)
        .order('recorded_at', { ascending: true });
      
      if (error) {
        console.error('❌ Error fetching video recordings:', error);
        throw error;
      }
      
      console.log('✅ Video recordings fetched:', data?.length || 0, 'videos');
      return data || [];
    } catch (error) {
      console.error('❌ Error in getVideoRecordings:', error);
      throw error;
    }
  },

  // Upload photo to storage
  async uploadPhoto(blob: Blob, fileName: string): Promise<string> {
    try {
      console.log('📸 Uploading photo:', fileName);
      
      const { data, error } = await supabase.storage
        .from('delivery-photos')
        .upload(fileName, blob);

      if (error) {
        console.error('❌ Error uploading photo:', error);
        throw error;
      }

      const { data: urlData } = supabase.storage
        .from('delivery-photos')
        .getPublicUrl(fileName);

      console.log('✅ Photo uploaded successfully:', urlData.publicUrl);
      return urlData.publicUrl;
    } catch (error) {
      console.error('❌ Error in uploadPhoto:', error);
      throw error;
    }
  },

  // Record photo in database
  async recordPhoto(
    deliveryId: string,
    photoType: 'pickup' | 'dropoff',
    photoUrl: string,
    photoNumber: number,
    fileSize: number
  ): Promise<void> {
    try {
      console.log('📸 Recording photo in database:', deliveryId, photoType, photoNumber);
      
      const { error } = await supabase
        .from('photo_recordings')
        .insert({
          delivery_id: deliveryId,
          photo_type: photoType,
          photo_url: photoUrl,
          photo_number: photoNumber,
          file_size: fileSize,
          recorded_at: new Date().toISOString(),
        });

      if (error) {
        console.error('❌ Error recording photo:', error);
        throw error;
      }

      console.log('✅ Photo recorded in database successfully');
    } catch (error) {
      console.error('❌ Error in recordPhoto:', error);
      throw error;
    }
  },

  // Get photo recordings for a delivery
  async getPhotoRecordings(deliveryId: string): Promise<any[]> {
    try {
      console.log('📸 Fetching photo recordings for delivery:', deliveryId);
      
      const { data, error } = await supabase
        .from('photo_recordings')
        .select('*')
        .eq('delivery_id', deliveryId)
        .order('photo_type', { ascending: true })
        .order('photo_number', { ascending: true });
      
      if (error) {
        console.error('❌ Error fetching photo recordings:', error);
        throw error;
      }
      
      console.log('✅ Photo recordings fetched:', data?.length || 0, 'photos');
      return data || [];
    } catch (error) {
      console.error('❌ Error in getPhotoRecordings:', error);
      throw error;
    }
  }
};
