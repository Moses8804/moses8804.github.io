import requests
import sys
import json
from datetime import datetime

class CleanCareAPITester:
    def __init__(self, base_url="https://shop-online-184.preview.emergentagent.com"):
        self.base_url = base_url
        self.token = None
        self.admin_token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.user_id = None
        self.admin_user_id = None
        self.created_product_id = None
        self.created_order_id = None

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/api/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        if headers:
            test_headers.update(headers)

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers, timeout=10)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=test_headers, timeout=10)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers, timeout=10)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    return success, response.json()
                except:
                    return success, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_detail = response.json()
                    print(f"   Error: {error_detail}")
                except:
                    print(f"   Response: {response.text}")
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_seed_database(self):
        """Test database seeding"""
        success, response = self.run_test(
            "Seed Database",
            "POST",
            "seed",
            200
        )
        return success

    def test_admin_login(self):
        """Test admin login"""
        success, response = self.run_test(
            "Admin Login",
            "POST",
            "auth/login",
            200,
            data={"email": "admin@cleancare.com", "password": "admin123"}
        )
        if success and 'token' in response:
            self.admin_token = response['token']
            self.admin_user_id = response['user']['id']
            print(f"   Admin logged in with ID: {self.admin_user_id}")
            return True
        return False

    def test_user_registration(self):
        """Test user registration"""
        test_email = f"test_user_{datetime.now().strftime('%H%M%S')}@test.com"
        success, response = self.run_test(
            "User Registration",
            "POST",
            "auth/register",
            200,
            data={
                "name": "Test User",
                "email": test_email,
                "password": "testpass123",
                "phone": "1234567890"
            }
        )
        if success and 'token' in response:
            self.token = response['token']
            self.user_id = response['user']['id']
            print(f"   User registered with ID: {self.user_id}")
            return True
        return False

    def test_get_products(self):
        """Test getting products"""
        success, response = self.run_test(
            "Get Products",
            "GET",
            "products",
            200
        )
        if success and isinstance(response, list) and len(response) > 0:
            print(f"   Found {len(response)} products")
            return True
        return False

    def test_get_featured_products(self):
        """Test getting featured products"""
        success, response = self.run_test(
            "Get Featured Products",
            "GET",
            "products?featured=true",
            200
        )
        if success and isinstance(response, list):
            featured_count = len([p for p in response if p.get('featured')])
            print(f"   Found {featured_count} featured products")
            return True
        return False

    def test_search_products(self):
        """Test product search"""
        success, response = self.run_test(
            "Search Products",
            "GET",
            "products?search=clean",
            200
        )
        if success and isinstance(response, list):
            print(f"   Search returned {len(response)} products")
            return True
        return False

    def test_get_product_by_id(self):
        """Test getting a specific product"""
        # First get products to get an ID
        success, products = self.run_test("Get Products for ID Test", "GET", "products", 200)
        if success and products and len(products) > 0:
            product_id = products[0]['id']
            success, response = self.run_test(
                "Get Product by ID",
                "GET",
                f"products/{product_id}",
                200
            )
            return success and response.get('id') == product_id
        return False

    def test_add_to_cart(self):
        """Test adding item to cart"""
        if not self.token:
            return False
        
        # Get a product first
        success, products = self.run_test("Get Products for Cart", "GET", "products", 200)
        if success and products and len(products) > 0:
            product_id = products[0]['id']
            success, response = self.run_test(
                "Add to Cart",
                "POST",
                "cart/add",
                200,
                data={"product_id": product_id, "quantity": 2},
                headers={"Authorization": f"Bearer {self.token}"}
            )
            return success
        return False

    def test_get_cart(self):
        """Test getting cart contents"""
        if not self.token:
            return False
        
        success, response = self.run_test(
            "Get Cart",
            "GET",
            "cart",
            200,
            headers={"Authorization": f"Bearer {self.token}"}
        )
        if success and 'items' in response:
            print(f"   Cart has {len(response['items'])} items, total: ${response.get('total', 0)}")
            return True
        return False

    def test_update_cart_item(self):
        """Test updating cart item quantity"""
        if not self.token:
            return False
        
        # Get cart to find an item
        success, cart = self.run_test("Get Cart for Update", "GET", "cart", 200, 
                                    headers={"Authorization": f"Bearer {self.token}"})
        if success and cart.get('items') and len(cart['items']) > 0:
            product_id = cart['items'][0]['product_id']
            success, response = self.run_test(
                "Update Cart Item",
                "PUT",
                f"cart/{product_id}",
                200,
                data={"quantity": 3},
                headers={"Authorization": f"Bearer {self.token}"}
            )
            return success
        return False

    def test_get_delivery_fees(self):
        """Test getting delivery fees"""
        success, response = self.run_test(
            "Get Delivery Fees",
            "GET",
            "delivery-fees",
            200
        )
        if success and 'standard' in response and 'express' in response:
            print(f"   Standard: ${response['standard']}, Express: ${response['express']}")
            return True
        return False

    def test_create_order(self):
        """Test creating an order"""
        if not self.token:
            return False
        
        success, response = self.run_test(
            "Create Order",
            "POST",
            "orders",
            200,
            data={
                "delivery_info": {
                    "full_name": "Test User",
                    "phone": "1234567890",
                    "address": "123 Test St",
                    "city": "Test City",
                    "postal_code": "12345",
                    "notes": "Test order"
                },
                "delivery_fee": 5.00
            },
            headers={"Authorization": f"Bearer {self.token}"}
        )
        if success and 'id' in response:
            self.created_order_id = response['id']
            print(f"   Order created with ID: {self.created_order_id}")
            return True
        return False

    def test_get_user_orders(self):
        """Test getting user orders"""
        if not self.token:
            return False
        
        success, response = self.run_test(
            "Get User Orders",
            "GET",
            "orders",
            200,
            headers={"Authorization": f"Bearer {self.token}"}
        )
        if success and isinstance(response, list):
            print(f"   User has {len(response)} orders")
            return True
        return False

    def test_get_order_by_id(self):
        """Test getting order by ID"""
        if not self.token or not self.created_order_id:
            return False
        
        success, response = self.run_test(
            "Get Order by ID",
            "GET",
            f"orders/{self.created_order_id}",
            200,
            headers={"Authorization": f"Bearer {self.token}"}
        )
        return success and response.get('id') == self.created_order_id

    def test_admin_stats(self):
        """Test admin stats"""
        if not self.admin_token:
            return False
        
        success, response = self.run_test(
            "Admin Stats",
            "GET",
            "admin/stats",
            200,
            headers={"Authorization": f"Bearer {self.admin_token}"}
        )
        if success and 'total_orders' in response:
            print(f"   Stats: {response['total_orders']} orders, {response['total_products']} products")
            return True
        return False

    def test_admin_create_product(self):
        """Test admin product creation"""
        if not self.admin_token:
            return False
        
        success, response = self.run_test(
            "Admin Create Product",
            "POST",
            "admin/products",
            200,
            data={
                "name": "Test Product",
                "description": "A test product for API testing",
                "price": 19.99,
                "category": "cleaning",
                "image_url": "https://images.unsplash.com/photo-1576834976341-53b1b975c6f9?w=500",
                "stock": 50,
                "featured": False
            },
            headers={"Authorization": f"Bearer {self.admin_token}"}
        )
        if success and 'id' in response:
            self.created_product_id = response['id']
            print(f"   Product created with ID: {self.created_product_id}")
            return True
        return False

    def test_admin_update_product(self):
        """Test admin product update"""
        if not self.admin_token or not self.created_product_id:
            return False
        
        success, response = self.run_test(
            "Admin Update Product",
            "PUT",
            f"admin/products/{self.created_product_id}",
            200,
            data={
                "name": "Updated Test Product",
                "price": 24.99,
                "featured": True
            },
            headers={"Authorization": f"Bearer {self.admin_token}"}
        )
        return success and response.get('name') == "Updated Test Product"

    def test_admin_get_orders(self):
        """Test admin get all orders"""
        if not self.admin_token:
            return False
        
        success, response = self.run_test(
            "Admin Get All Orders",
            "GET",
            "admin/orders",
            200,
            headers={"Authorization": f"Bearer {self.admin_token}"}
        )
        if success and isinstance(response, list):
            print(f"   Admin sees {len(response)} total orders")
            return True
        return False

    def test_admin_update_order_status(self):
        """Test admin order status update"""
        if not self.admin_token or not self.created_order_id:
            return False
        
        success, response = self.run_test(
            "Admin Update Order Status",
            "PUT",
            f"admin/orders/{self.created_order_id}?status=processing&payment_status=paid",
            200,
            headers={"Authorization": f"Bearer {self.admin_token}"}
        )
        return success and response.get('status') == 'processing'

    def test_admin_delete_product(self):
        """Test admin product deletion"""
        if not self.admin_token or not self.created_product_id:
            return False
        
        success, response = self.run_test(
            "Admin Delete Product",
            "DELETE",
            f"admin/products/{self.created_product_id}",
            200,
            headers={"Authorization": f"Bearer {self.admin_token}"}
        )
        return success

def main():
    print("🧪 Starting CleanCare Store API Tests")
    print("=" * 50)
    
    tester = CleanCareAPITester()
    
    # Test sequence
    tests = [
        ("Database Seeding", tester.test_seed_database),
        ("Admin Login", tester.test_admin_login),
        ("User Registration", tester.test_user_registration),
        ("Get Products", tester.test_get_products),
        ("Get Featured Products", tester.test_get_featured_products),
        ("Search Products", tester.test_search_products),
        ("Get Product by ID", tester.test_get_product_by_id),
        ("Add to Cart", tester.test_add_to_cart),
        ("Get Cart", tester.test_get_cart),
        ("Update Cart Item", tester.test_update_cart_item),
        ("Get Delivery Fees", tester.test_get_delivery_fees),
        ("Create Order", tester.test_create_order),
        ("Get User Orders", tester.test_get_user_orders),
        ("Get Order by ID", tester.test_get_order_by_id),
        ("Admin Stats", tester.test_admin_stats),
        ("Admin Create Product", tester.test_admin_create_product),
        ("Admin Update Product", tester.test_admin_update_product),
        ("Admin Get Orders", tester.test_admin_get_orders),
        ("Admin Update Order Status", tester.test_admin_update_order_status),
        ("Admin Delete Product", tester.test_admin_delete_product),
    ]
    
    failed_tests = []
    
    for test_name, test_func in tests:
        try:
            if not test_func():
                failed_tests.append(test_name)
        except Exception as e:
            print(f"❌ {test_name} - Exception: {str(e)}")
            failed_tests.append(test_name)
    
    # Print results
    print("\n" + "=" * 50)
    print(f"📊 Test Results: {tester.tests_passed}/{tester.tests_run} passed")
    
    if failed_tests:
        print(f"\n❌ Failed Tests ({len(failed_tests)}):")
        for test in failed_tests:
            print(f"   - {test}")
    else:
        print("\n🎉 All tests passed!")
    
    success_rate = (tester.tests_passed / tester.tests_run * 100) if tester.tests_run > 0 else 0
    print(f"\n📈 Success Rate: {success_rate:.1f}%")
    
    return 0 if len(failed_tests) == 0 else 1

if __name__ == "__main__":
    sys.exit(main())