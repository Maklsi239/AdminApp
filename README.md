# FurryFriends Doctor App 🏥

A comprehensive React Native application for veterinarians and pet care professionals to manage appointments, boarding services, and delivery operations.

## 🌟 Features

### 👨‍⚕️ Doctor Dashboard
- **Appointment Management**: View and manage medical appointments
- **Boarding Services**: Handle pet boarding requests
- **Real-time Updates**: Live notifications for new appointments and services
- **Profile Management**: Edit doctor profile and clinic information

### 🚚 Delivery Management
- **Delivery Requests**: Accept or reject delivery requests
- **Real-time Tracking**: Monitor delivery status and updates
- **Photo Documentation**: Capture photos during pickup and dropoff
- **Route Management**: Track delivery routes and locations

### 🔧 Admin Panel
- **Product Management**: Add, edit, and delete products
- **Price Management**: Update product prices and categories
- **Statistics Dashboard**: View sales and service statistics
- **Inventory Control**: Manage product stock and availability

## 🚀 Getting Started

### Prerequisites
- Node.js (v16 or higher)
- npm or yarn
- Expo CLI
- iOS Simulator or Android Emulator (for testing)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/furry-friends-doctor-app.git
   cd furry-friends-doctor-app
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment**
   - Update `src/lib/supabase.ts` with your Supabase credentials
   - Configure database tables (see Database Setup section)

4. **Start the development server**
   ```bash
   npx expo start
   ```

## 🗄️ Database Setup

The app requires the following Supabase tables:

### Core Tables
- `doctors` - Doctor profiles and clinic information
- `appointments` - Medical appointments
- `boarding_services` - Pet boarding requests
- `deliveries` - Delivery requests and tracking
- `delivery_personnel` - Delivery staff information

### Supporting Tables
- `pets` - Pet information
- `users` - Customer profiles
- `clinics` - Clinic information
- `services` - Medical services offered
- `products` - Product catalog
- `photo_recordings` - Delivery photo documentation

## 📱 User Roles

### Doctor Login
- **Phone**: `5544422222`
- **Name**: أحمد محمد
- **Clinic**: عيادة الحيوانات الأليفة المتقدمة

### Delivery Person Login
- **Phone**: `5544433333`
- **Name**: موظف التوصيل
- **Role**: Delivery management

### Boarding Service Login
- **Phone**: `5544400000`
- **Name**: مركز رعاية الحيوانات الأليفة
- **Role**: Boarding service management

## 🔧 Configuration

### Supabase Setup
1. Create a new Supabase project
2. Run the SQL scripts in the `database/` folder
3. Update the Supabase URL and anon key in `src/lib/supabase.ts`

### Expo Configuration
- Update `app.json` with your project details
- Configure EAS build settings in `eas.json`

## 📦 Build and Deploy

### Development Build
```bash
npx expo run:ios
npx expo run:android
```

### Production Build
```bash
npx eas build --platform all
```

## 🧪 Testing

### Test Users
- **Doctor**: 5544422222
- **Delivery**: 5544433333
- **Boarding**: 5544400000

### Test Flow
1. Login with any of the test numbers
2. Navigate through different screens
3. Test real-time updates
4. Verify logout functionality

## 📱 Screenshots

### Doctor Dashboard
- Appointment list with real-time updates
- Boarding service management
- Statistics and analytics

### Delivery Dashboard
- Delivery requests queue
- Accept/reject functionality
- Photo capture system

### Admin Panel
- Product management interface
- Price and inventory control
- Sales analytics

## 🔄 Real-time Features

- **Live Notifications**: Instant updates for new appointments
- **Delivery Tracking**: Real-time delivery status updates
- **Photo Uploads**: Automatic photo documentation
- **Status Updates**: Live status changes across all screens

## 🛠️ Technology Stack

- **Frontend**: React Native with Expo
- **Backend**: Supabase (PostgreSQL + Real-time)
- **State Management**: React Context + Hooks
- **Navigation**: React Navigation
- **UI Components**: Custom components with RTL support
- **Storage**: Supabase Storage for photos and files

## 📋 API Endpoints

### Supabase Functions
- `process_boarding_service_payment` - Handle boarding payments
- `accept_delivery` - Accept delivery requests
- `reject_delivery` - Reject delivery requests

### Real-time Subscriptions
- `deliveries` table changes
- `appointments` table updates
- `boarding_services` table changes

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 📞 Support

For support and questions:
- Create an issue in this repository
- Contact the development team
- Check the documentation in the `docs/` folder

## 🔗 Related Projects

- [FurryFriends Main App](https://github.com/yourusername/furry-friends-main-app) - Customer-facing mobile app
- [FurryFriends Web Admin](https://github.com/yourusername/furry-friends-web-admin) - Web-based admin panel

## 📈 Roadmap

- [ ] Multi-language support
- [ ] Advanced analytics dashboard
- [ ] Integration with veterinary management systems
- [ ] Mobile app for pet owners
- [ ] API documentation
- [ ] Automated testing suite

---

**Made with ❤️ for pet care professionals**