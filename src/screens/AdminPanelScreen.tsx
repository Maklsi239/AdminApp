import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Alert,
  Modal,
  FlatList,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../lib/supabase';

interface Product {
  id: string;
  name: string;
  price: number;
  category: string;
  pet_type: string;
  description: string;
  image?: string;
  is_active: boolean;
}

interface AdminStats {
  totalProducts: number;
  totalUsers: number;
  totalAppointments: number;
  totalBoardingServices: number;
}

export const AdminPanelScreen: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [stats, setStats] = useState<AdminStats>({
    totalProducts: 0,
    totalUsers: 0,
    totalAppointments: 0,
    totalBoardingServices: 0,
  });
  const [loading, setLoading] = useState(false);
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [newProduct, setNewProduct] = useState({
    name: '',
    price: '',
    category: 'toys',
    pet_type: 'both',
    description: '',
  });
  const [showCategoryPicker, setShowCategoryPicker] = useState(false);
  const [showPetTypePicker, setShowPetTypePicker] = useState(false);
  const [showEditCategoryPicker, setShowEditCategoryPicker] = useState(false);
  const [showEditPetTypePicker, setShowEditPetTypePicker] = useState(false);

  // Valid options for dropdowns
  const validCategories = [
    { value: 'toys', label: 'ألعاب' },
    { value: 'food', label: 'طعام' },
    { value: 'accessories', label: 'إكسسوارات' },
    { value: 'health', label: 'صحة' },
    { value: 'grooming', label: 'عناية' },
    { value: 'service', label: 'خدمات' },
  ];

  const validPetTypes = [
    { value: 'both', label: 'الكلاب والقطط' },
    { value: 'dog', label: 'كلاب' },
    { value: 'cat', label: 'قطط' },
  ];

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      await Promise.all([
        loadProducts(),
        loadStats(),
      ]);
    } catch (error) {
      console.error('Error loading admin data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadProducts = async () => {
    try {
      console.log('🔧 Loading products...');
      
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .eq('is_active', true)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('❌ Supabase error:', error);
        throw error;
      }

      console.log('✅ Products loaded:', data?.length || 0, 'products');
      setProducts(data || []);
    } catch (error) {
      console.error('❌ Error loading products:', error);
      Alert.alert('خطأ', `فشل في تحميل المنتجات: ${error.message || 'خطأ غير معروف'}`);
    }
  };

  const loadStats = async () => {
    try {
      const [productsResult, usersResult, appointmentsResult, boardingResult] = await Promise.all([
        supabase.from('products').select('id', { count: 'exact' }),
        supabase.from('users').select('id', { count: 'exact' }),
        supabase.from('appointments').select('id', { count: 'exact' }),
        supabase.from('boarding_services').select('id', { count: 'exact' }),
      ]);

      setStats({
        totalProducts: productsResult.count || 0,
        totalUsers: usersResult.count || 0,
        totalAppointments: appointmentsResult.count || 0,
        totalBoardingServices: boardingResult.count || 0,
      });
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  };

  const handleAddProduct = async () => {
    if (!newProduct.name || !newProduct.price || !newProduct.category || !newProduct.pet_type) {
      Alert.alert('خطأ', 'يرجى ملء جميع الحقول المطلوبة');
      return;
    }

    try {
      console.log('🔧 Adding new product:', newProduct);
      
      const { data, error } = await supabase
        .from('products')
        .insert({
          name: newProduct.name,
          price: parseFloat(newProduct.price),
          category: newProduct.category,
          pet_type: newProduct.pet_type,
          description: newProduct.description,
          is_active: true,
        })
        .select();

      if (error) {
        console.error('❌ Supabase error:', error);
        throw error;
      }

      if (!data || data.length === 0) {
        throw new Error('Product creation failed');
      }

      console.log('✅ Product added successfully:', data[0]);
      Alert.alert('نجح', 'تم إضافة المنتج بنجاح');
      setNewProduct({ name: '', price: '', category: 'toys', pet_type: 'both', description: '' });
      setShowAddProduct(false);
      await loadProducts();
    } catch (error) {
      console.error('❌ Error adding product:', error);
      Alert.alert('خطأ', `فشل في إضافة المنتج: ${error.message || 'خطأ غير معروف'}`);
    }
  };

  const handleUpdateProduct = async (product: Product) => {
    try {
      console.log('🔧 Updating product:', product);
      
      const { data, error } = await supabase
        .from('products')
        .update({
          name: product.name,
          price: product.price,
          category: product.category,
          pet_type: product.pet_type,
          description: product.description,
        })
        .eq('id', product.id)
        .select();

      if (error) {
        console.error('❌ Supabase error:', error);
        throw error;
      }

      if (!data || data.length === 0) {
        throw new Error('Product not found or update failed');
      }

      console.log('✅ Product updated successfully:', data[0]);
      Alert.alert('نجح', 'تم تحديث المنتج بنجاح');
      setEditingProduct(null);
      await loadProducts();
    } catch (error) {
      console.error('❌ Error updating product:', error);
      Alert.alert('خطأ', `فشل في تحديث المنتج: ${error.message || 'خطأ غير معروف'}`);
    }
  };

  const handleDeleteProduct = async (productId: string) => {
    Alert.alert(
      'تأكيد الحذف',
      'هل أنت متأكد من حذف هذا المنتج؟',
      [
        { text: 'إلغاء', style: 'cancel' },
        {
          text: 'حذف',
          style: 'destructive',
          onPress: async () => {
            try {
              console.log('🔧 Deleting product:', productId);
              
              const { data, error } = await supabase
                .from('products')
                .delete()
                .eq('id', productId)
                .select();

              if (error) {
                console.error('❌ Supabase error:', error);
                throw error;
              }

              if (!data || data.length === 0) {
                throw new Error('Product not found or deletion failed');
              }

              console.log('✅ Product deleted successfully:', data[0]);
              Alert.alert('نجح', 'تم حذف المنتج بنجاح');
              await loadProducts();
            } catch (error) {
              console.error('❌ Error deleting product:', error);
              Alert.alert('خطأ', `فشل في حذف المنتج: ${error.message || 'خطأ غير معروف'}`);
            }
          },
        },
      ]
    );
  };

  const renderProduct = ({ item }: { item: Product }) => (
    <View style={styles.productCard}>
      <View style={styles.productHeader}>
        <Text style={styles.productName}>{item.name}</Text>
        <View style={styles.productActions}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => setEditingProduct(item)}
          >
            <Ionicons name="pencil" size={16} color="#007AFF" />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => handleDeleteProduct(item.id)}
          >
            <Ionicons name="trash" size={16} color="#FF3B30" />
          </TouchableOpacity>
        </View>
      </View>
      <Text style={styles.productPrice}>{item.price} ريال</Text>
      <Text style={styles.productCategory}>{item.category} - {item.pet_type}</Text>
      <Text style={styles.productDescription}>{item.description}</Text>
    </View>
  );

  const renderStatsCard = (title: string, value: number, icon: string, color: string) => (
    <View style={[styles.statsCard, { borderLeftColor: color }]}>
      <Ionicons name={icon as any} size={24} color={color} />
      <View style={styles.statsContent}>
        <Text style={styles.statsValue}>{value}</Text>
        <Text style={styles.statsTitle}>{title}</Text>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>لوحة الإدارة</Text>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => setShowAddProduct(true)}
        >
          <Ionicons name="add" size={20} color="white" />
          <Text style={styles.addButtonText}>إضافة منتج</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.content}>
        {/* Stats Section */}
        <View style={styles.statsSection}>
          <Text style={styles.sectionTitle}>إحصائيات النظام</Text>
          <View style={styles.statsGrid}>
            {renderStatsCard('المنتجات', stats.totalProducts, 'cube', '#007AFF')}
            {renderStatsCard('المستخدمين', stats.totalUsers, 'people', '#34C759')}
            {renderStatsCard('المواعيد', stats.totalAppointments, 'calendar', '#FF9500')}
            {renderStatsCard('خدمات المبيت', stats.totalBoardingServices, 'home', '#AF52DE')}
          </View>
        </View>

        {/* Products Section */}
        <View style={styles.productsSection}>
          <Text style={styles.sectionTitle}>إدارة المنتجات</Text>
          <FlatList
            data={products}
            renderItem={renderProduct}
            keyExtractor={(item) => item.id}
            showsVerticalScrollIndicator={false}
            style={styles.productsList}
          />
        </View>
      </View>

      {/* Add Product Modal */}
      <Modal visible={showAddProduct} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>إضافة منتج جديد</Text>
            
            <TextInput
              style={styles.input}
              placeholder="اسم المنتج"
              value={newProduct.name}
              onChangeText={(text) => setNewProduct({ ...newProduct, name: text })}
            />
            
            <TextInput
              style={styles.input}
              placeholder="السعر"
              value={newProduct.price}
              onChangeText={(text) => setNewProduct({ ...newProduct, price: text })}
              keyboardType="numeric"
            />
            
            <View style={styles.pickerContainer}>
              <Text style={styles.pickerLabel}>الفئة</Text>
              <TouchableOpacity
                style={styles.pickerButton}
                onPress={() => setShowCategoryPicker(true)}
              >
                <Text style={styles.pickerButtonText}>
                  {validCategories.find(cat => cat.value === newProduct.category)?.label || 'اختر الفئة'}
                </Text>
                <Ionicons name="chevron-down" size={20} color="#666" />
              </TouchableOpacity>
            </View>
            
            <View style={styles.pickerContainer}>
              <Text style={styles.pickerLabel}>نوع الحيوان</Text>
              <TouchableOpacity
                style={styles.pickerButton}
                onPress={() => setShowPetTypePicker(true)}
              >
                <Text style={styles.pickerButtonText}>
                  {validPetTypes.find(pet => pet.value === newProduct.pet_type)?.label || 'اختر نوع الحيوان'}
                </Text>
                <Ionicons name="chevron-down" size={20} color="#666" />
              </TouchableOpacity>
            </View>
            
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="الوصف"
              value={newProduct.description}
              onChangeText={(text) => setNewProduct({ ...newProduct, description: text })}
              multiline
              numberOfLines={3}
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setShowAddProduct(false)}
              >
                <Text style={styles.cancelButtonText}>إلغاء</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.saveButton]}
                onPress={handleAddProduct}
              >
                <Text style={styles.saveButtonText}>حفظ</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Edit Product Modal */}
      <Modal visible={!!editingProduct} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>تعديل المنتج</Text>
            
            {editingProduct && (
              <>
                <TextInput
                  style={styles.input}
                  placeholder="اسم المنتج"
                  value={editingProduct.name}
                  onChangeText={(text) => setEditingProduct({ ...editingProduct, name: text })}
                />
                
                <TextInput
                  style={styles.input}
                  placeholder="السعر"
                  value={editingProduct.price.toString()}
                  onChangeText={(text) => setEditingProduct({ ...editingProduct, price: parseFloat(text) || 0 })}
                  keyboardType="numeric"
                />
                
                <View style={styles.pickerContainer}>
                  <Text style={styles.pickerLabel}>الفئة</Text>
                  <TouchableOpacity
                    style={styles.pickerButton}
                    onPress={() => setShowEditCategoryPicker(true)}
                  >
                    <Text style={styles.pickerButtonText}>
                      {validCategories.find(cat => cat.value === editingProduct.category)?.label || 'اختر الفئة'}
                    </Text>
                    <Ionicons name="chevron-down" size={20} color="#666" />
                  </TouchableOpacity>
                </View>
                
                <View style={styles.pickerContainer}>
                  <Text style={styles.pickerLabel}>نوع الحيوان</Text>
                  <TouchableOpacity
                    style={styles.pickerButton}
                    onPress={() => setShowEditPetTypePicker(true)}
                  >
                    <Text style={styles.pickerButtonText}>
                      {validPetTypes.find(pet => pet.value === editingProduct.pet_type)?.label || 'اختر نوع الحيوان'}
                    </Text>
                    <Ionicons name="chevron-down" size={20} color="#666" />
                  </TouchableOpacity>
                </View>
                
                <TextInput
                  style={[styles.input, styles.textArea]}
                  placeholder="الوصف"
                  value={editingProduct.description}
                  onChangeText={(text) => setEditingProduct({ ...editingProduct, description: text })}
                  multiline
                  numberOfLines={3}
                />

                <View style={styles.modalActions}>
                  <TouchableOpacity
                    style={[styles.modalButton, styles.cancelButton]}
                    onPress={() => setEditingProduct(null)}
                  >
                    <Text style={styles.cancelButtonText}>إلغاء</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.modalButton, styles.saveButton]}
                    onPress={() => handleUpdateProduct(editingProduct)}
                  >
                    <Text style={styles.saveButtonText}>حفظ</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* Category Picker Modal */}
      <Modal
        visible={showCategoryPicker}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowCategoryPicker(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.pickerModal}>
            <Text style={styles.pickerModalTitle}>اختر الفئة</Text>
            {validCategories.map((category) => (
              <TouchableOpacity
                key={category.value}
                style={styles.pickerOption}
                onPress={() => {
                  setNewProduct({ ...newProduct, category: category.value });
                  setShowCategoryPicker(false);
                }}
              >
                <Text style={styles.pickerOptionText}>{category.label}</Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity
              style={styles.pickerCancelButton}
              onPress={() => setShowCategoryPicker(false)}
            >
              <Text style={styles.pickerCancelText}>إلغاء</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Pet Type Picker Modal */}
      <Modal
        visible={showPetTypePicker}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowPetTypePicker(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.pickerModal}>
            <Text style={styles.pickerModalTitle}>اختر نوع الحيوان</Text>
            {validPetTypes.map((petType) => (
              <TouchableOpacity
                key={petType.value}
                style={styles.pickerOption}
                onPress={() => {
                  setNewProduct({ ...newProduct, pet_type: petType.value });
                  setShowPetTypePicker(false);
                }}
              >
                <Text style={styles.pickerOptionText}>{petType.label}</Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity
              style={styles.pickerCancelButton}
              onPress={() => setShowPetTypePicker(false)}
            >
              <Text style={styles.pickerCancelText}>إلغاء</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Edit Category Picker Modal */}
      <Modal
        visible={showEditCategoryPicker}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowEditCategoryPicker(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.pickerModal}>
            <Text style={styles.pickerModalTitle}>اختر الفئة</Text>
            {validCategories.map((category) => (
              <TouchableOpacity
                key={category.value}
                style={styles.pickerOption}
                onPress={() => {
                  setEditingProduct({ ...editingProduct, category: category.value });
                  setShowEditCategoryPicker(false);
                }}
              >
                <Text style={styles.pickerOptionText}>{category.label}</Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity
              style={styles.pickerCancelButton}
              onPress={() => setShowEditCategoryPicker(false)}
            >
              <Text style={styles.pickerCancelText}>إلغاء</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Edit Pet Type Picker Modal */}
      <Modal
        visible={showEditPetTypePicker}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowEditPetTypePicker(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.pickerModal}>
            <Text style={styles.pickerModalTitle}>اختر نوع الحيوان</Text>
            {validPetTypes.map((petType) => (
              <TouchableOpacity
                key={petType.value}
                style={styles.pickerOption}
                onPress={() => {
                  setEditingProduct({ ...editingProduct, pet_type: petType.value });
                  setShowEditPetTypePicker(false);
                }}
              >
                <Text style={styles.pickerOptionText}>{petType.label}</Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity
              style={styles.pickerCancelButton}
              onPress={() => setShowEditPetTypePicker(false)}
            >
              <Text style={styles.pickerCancelText}>إلغاء</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    paddingTop: 20,
    paddingBottom: 16,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
    minHeight: 60,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#333',
    flex: 1,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#007AFF',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 8,
    marginLeft: 12,
  },
  addButtonText: {
    color: 'white',
    marginLeft: 6,
    fontWeight: '600',
    fontSize: 14,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  productsList: {
    flex: 1,
  },
  statsSection: {
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 16,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  statsCard: {
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 12,
    borderLeftWidth: 4,
    width: '48%',
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  statsContent: {
    marginLeft: 12,
  },
  statsValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  statsTitle: {
    fontSize: 14,
    color: '#666',
  },
  productsSection: {
    flex: 1,
  },
  productCard: {
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  productHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  productName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    flex: 1,
  },
  productActions: {
    flexDirection: 'row',
  },
  actionButton: {
    padding: 8,
    marginLeft: 8,
    borderRadius: 6,
    backgroundColor: '#f0f0f0',
  },
  productPrice: {
    fontSize: 16,
    fontWeight: '600',
    color: '#007AFF',
    marginBottom: 4,
  },
  productCategory: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  productDescription: {
    fontSize: 14,
    color: '#333',
    lineHeight: 20,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 24,
    width: '90%',
    maxHeight: '80%',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 20,
    textAlign: 'center',
  },
  input: {
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
    fontSize: 16,
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
  },
  modalButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginHorizontal: 8,
  },
  cancelButton: {
    backgroundColor: '#f0f0f0',
  },
  cancelButtonText: {
    color: '#666',
    fontWeight: '600',
  },
  saveButton: {
    backgroundColor: '#007AFF',
  },
  saveButtonText: {
    color: 'white',
    fontWeight: '600',
  },
  pickerContainer: {
    marginBottom: 16,
  },
  pickerLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  pickerWrapper: {
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    backgroundColor: 'white',
  },
  picker: {
    height: 50,
  },
  pickerButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    padding: 12,
    backgroundColor: 'white',
  },
  pickerButtonText: {
    fontSize: 16,
    color: '#333',
  },
  pickerModal: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    width: '80%',
    maxHeight: '60%',
  },
  pickerModalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 16,
    textAlign: 'center',
  },
  pickerOption: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  pickerOptionText: {
    fontSize: 16,
    color: '#333',
  },
  pickerCancelButton: {
    marginTop: 16,
    padding: 12,
    backgroundColor: '#f0f0f0',
    borderRadius: 8,
    alignItems: 'center',
  },
  pickerCancelText: {
    fontSize: 16,
    color: '#666',
    fontWeight: '600',
  },
});
