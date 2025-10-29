-- Create photo_recordings table
CREATE TABLE IF NOT EXISTS photo_recordings (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  delivery_id UUID NOT NULL REFERENCES deliveries(id) ON DELETE CASCADE,
  photo_type TEXT NOT NULL CHECK (photo_type IN ('pickup', 'dropoff')),
  photo_url TEXT NOT NULL,
  photo_number INTEGER NOT NULL,
  file_size BIGINT NOT NULL,
  recorded_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create RLS policies for photo_recordings
ALTER TABLE photo_recordings ENABLE ROW LEVEL SECURITY;

-- Policy for delivery personnel to insert their own photos
CREATE POLICY "Delivery personnel can insert photos" ON photo_recordings
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM deliveries d
      WHERE d.id = delivery_id
      AND d.delivery_person_id = auth.uid()
    )
  );

-- Policy for delivery personnel to view their own photos
CREATE POLICY "Delivery personnel can view their photos" ON photo_recordings
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM deliveries d
      WHERE d.id = delivery_id
      AND d.delivery_person_id = auth.uid()
    )
  );

-- Policy for users to view photos of their deliveries
CREATE POLICY "Users can view their delivery photos" ON photo_recordings
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM deliveries d
      WHERE d.id = delivery_id
      AND d.user_id = auth.uid()
    )
  );

-- Create delivery-photos storage bucket
INSERT INTO storage.buckets (id, name, public)
VALUES ('delivery-photos', 'delivery-photos', true)
ON CONFLICT (id) DO NOTHING;

-- Create storage policies for delivery-photos bucket
CREATE POLICY "Delivery personnel can upload photos" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'delivery-photos'
    AND EXISTS (
      SELECT 1 FROM deliveries d
      WHERE d.id::text = (storage.foldername(name))[1]
      AND d.delivery_person_id = auth.uid()
    )
  );

CREATE POLICY "Anyone can view delivery photos" ON storage.objects
  FOR SELECT USING (bucket_id = 'delivery-photos');

-- Add indexes for better performance
CREATE INDEX IF NOT EXISTS idx_photo_recordings_delivery_id ON photo_recordings(delivery_id);
CREATE INDEX IF NOT EXISTS idx_photo_recordings_photo_type ON photo_recordings(photo_type);
CREATE INDEX IF NOT EXISTS idx_photo_recordings_recorded_at ON photo_recordings(recorded_at);

-- Add trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_photo_recordings_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_photo_recordings_updated_at
  BEFORE UPDATE ON photo_recordings
  FOR EACH ROW
  EXECUTE FUNCTION update_photo_recordings_updated_at();




