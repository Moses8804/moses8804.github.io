import requests
import sys
import json
from datetime import datetime

class GoldenLadiesAPITester:
    def __init__(self, base_url="https://shop-online-184.preview.emergentagent.com"):
        self.base_url = base_url
        self.token = None
        self.admin_token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.user_id = None
        self.admin_user_id = None
        self.created_plan_id = None
        self.created_investment_id = None
        self.created_deposit_id = None
        self.created_withdrawal_id = None
        self.kyc_id = None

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
                response = requests.get(url, headers=test_headers, timeout=15)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers, timeout=15)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=test_headers, timeout=15)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers, timeout=15)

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
        """Test admin login with provided credentials"""
        success, response = self.run_test(
            "Admin Login",
            "POST",
            "auth/login",
            200,
            data={"email": "admin@goldenladies.com", "password": "admin123"}
        )
        if success and 'token' in response:
            self.admin_token = response['token']
            self.admin_user_id = response['user']['id']
            print(f"   Admin logged in with ID: {self.admin_user_id}")
            return True
        return False

    def test_user_registration(self):
        """Test user registration with referral system"""
        test_email = f"test_user_{datetime.now().strftime('%H%M%S')}@test.com"
        success, response = self.run_test(
            "User Registration",
            "POST",
            "auth/register",
            200,
            data={
                "email": test_email,
                "password": "testpass123",
                "full_name": "Test User",
                "phone": "1234567890"
            }
        )
        if success and 'token' in response:
            self.token = response['token']
            self.user_id = response['user']['id']
            print(f"   User registered with ID: {self.user_id}")
            print(f"   Referral code: {response['user'].get('referral_code')}")
            return True
        return False

    def test_user_login(self):
        """Test user login"""
        # Use the registered user email
        test_email = f"test_user_{datetime.now().strftime('%H%M%S')}@test.com"
        success, response = self.run_test(
            "User Login",
            "POST",
            "auth/login",
            200,
            data={"email": test_email, "password": "testpass123"}
        )
        return success

    def test_get_me(self):
        """Test getting current user info"""
        if not self.token:
            return False
        
        success, response = self.run_test(
            "Get Current User",
            "GET",
            "auth/me",
            200,
            headers={"Authorization": f"Bearer {self.token}"}
        )
        if success and response.get('id') == self.user_id:
            print(f"   User balance ZAR: R{response.get('balance_zar', 0)}")
            print(f"   User balance USDT: {response.get('balance_usdt', 0)} USDT")
            return True
        return False

    def test_get_investment_plans(self):
        """Test getting investment plans"""
        success, response = self.run_test(
            "Get Investment Plans",
            "GET",
            "plans",
            200
        )
        if success and isinstance(response, list) and len(response) > 0:
            print(f"   Found {len(response)} investment plans")
            zar_plans = [p for p in response if p.get('currency') == 'ZAR']
            usdt_plans = [p for p in response if p.get('currency') == 'USDT']
            print(f"   ZAR plans: {len(zar_plans)}, USDT plans: {len(usdt_plans)}")
            return True
        return False

    def test_get_plan_by_id(self):
        """Test getting specific investment plan"""
        # First get plans to get an ID
        success, plans = self.run_test("Get Plans for ID Test", "GET", "plans", 200)
        if success and plans and len(plans) > 0:
            plan_id = plans[0]['id']
            success, response = self.run_test(
                "Get Plan by ID",
                "GET",
                f"plans/{plan_id}",
                200
            )
            return success and response.get('id') == plan_id
        return False

    def test_kyc_submit(self):
        """Test KYC submission"""
        if not self.token:
            return False
        
        success, response = self.run_test(
            "Submit KYC",
            "POST",
            "kyc/submit",
            200,
            data={
                "id_type": "national_id",
                "id_number": "1234567890123",
                "id_front_image": "base64_image_data_front",
                "id_back_image": "base64_image_data_back",
                "selfie_image": "base64_selfie_data"
            },
            headers={"Authorization": f"Bearer {self.token}"}
        )
        if success and 'kyc_id' in response:
            self.kyc_id = response['kyc_id']
            print(f"   KYC submitted with ID: {self.kyc_id}")
            return True
        return False

    def test_kyc_status(self):
        """Test getting KYC status"""
        if not self.token:
            return False
        
        success, response = self.run_test(
            "Get KYC Status",
            "GET",
            "kyc/status",
            200,
            headers={"Authorization": f"Bearer {self.token}"}
        )
        if success and 'kyc_status' in response:
            print(f"   KYC status: {response['kyc_status']}")
            return True
        return False

    def test_get_payment_details(self):
        """Test getting deposit payment details"""
        if not self.token:
            return False
        
        success, response = self.run_test(
            "Get Payment Details",
            "GET",
            "deposits/payment-details",
            200,
            headers={"Authorization": f"Bearer {self.token}"}
        )
        if success and 'bank_transfer' in response and 'minimum_deposit' in response:
            print(f"   Min deposit ZAR: R{response['minimum_deposit']['ZAR']}")
            print(f"   Min deposit USDT: {response['minimum_deposit']['USDT']} USDT")
            return True
        return False

    def test_create_deposit(self):
        """Test creating a deposit"""
        if not self.token:
            return False
        
        success, response = self.run_test(
            "Create Deposit",
            "POST",
            "deposits",
            200,
            data={
                "amount": 500,  # Above R200 minimum
                "currency": "ZAR",
                "payment_method": "bank_transfer",
                "transaction_reference": "TEST123456"
            },
            headers={"Authorization": f"Bearer {self.token}"}
        )
        if success and 'deposit_id' in response:
            self.created_deposit_id = response['deposit_id']
            print(f"   Deposit created with ID: {self.created_deposit_id}")
            return True
        return False

    def test_get_user_deposits(self):
        """Test getting user deposits"""
        if not self.token:
            return False
        
        success, response = self.run_test(
            "Get User Deposits",
            "GET",
            "deposits",
            200,
            headers={"Authorization": f"Bearer {self.token}"}
        )
        if success and isinstance(response, list):
            print(f"   User has {len(response)} deposits")
            return True
        return False

    def test_get_withdrawal_fee(self):
        """Test getting withdrawal fee info"""
        success, response = self.run_test(
            "Get Withdrawal Fee",
            "GET",
            "withdrawal-fee",
            200
        )
        if success and 'fee_percentage' in response:
            print(f"   Withdrawal fee: {response['fee_percentage']}%")
            return True
        return False

    def test_create_withdrawal_without_kyc(self):
        """Test creating withdrawal without KYC (should fail)"""
        if not self.token:
            return False
        
        success, response = self.run_test(
            "Create Withdrawal (No KYC)",
            "POST",
            "withdrawals",
            403,  # Should fail due to KYC requirement
            data={
                "amount": 100,
                "currency": "ZAR",
                "payment_method": "bank_transfer",
                "bank_name": "FNB",
                "account_number": "1234567890",
                "account_holder": "Test User"
            },
            headers={"Authorization": f"Bearer {self.token}"}
        )
        return success  # Success means it correctly returned 403

    def test_get_referral_info(self):
        """Test getting referral information"""
        if not self.token:
            return False
        
        success, response = self.run_test(
            "Get Referral Info",
            "GET",
            "referrals",
            200,
            headers={"Authorization": f"Bearer {self.token}"}
        )
        if success and 'referral_code' in response and 'level_stats' in response:
            print(f"   Referral code: {response['referral_code']}")
            print(f"   Total referrals: {response['total_referrals']}")
            print(f"   Referral earnings: R{response['referral_earnings']}")
            # Check 4-level bonus structure
            levels = response['level_stats']
            print(f"   Level bonuses: L1=R{levels['level_1']['bonus_per_referral']}, L2=R{levels['level_2']['bonus_per_referral']}, L3=R{levels['level_3']['bonus_per_referral']}, L4=R{levels['level_4']['bonus_per_referral']}")
            return True
        return False

    def test_get_products(self):
        """Test getting gold shop products"""
        success, response = self.run_test(
            "Get Gold Products",
            "GET",
            "products",
            200
        )
        if success and isinstance(response, list) and len(response) > 0:
            print(f"   Found {len(response)} gold products")
            categories = set(p.get('category') for p in response)
            print(f"   Categories: {', '.join(categories)}")
            return True
        return False

    def test_get_product_by_id(self):
        """Test getting specific product"""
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

    def test_get_transactions(self):
        """Test getting user transactions"""
        if not self.token:
            return False
        
        success, response = self.run_test(
            "Get User Transactions",
            "GET",
            "transactions",
            200,
            headers={"Authorization": f"Bearer {self.token}"}
        )
        if success and isinstance(response, list):
            print(f"   User has {len(response)} transactions")
            return True
        return False

    # Admin Tests
    def test_admin_stats(self):
        """Test admin dashboard stats"""
        if not self.admin_token:
            return False
        
        success, response = self.run_test(
            "Admin Stats",
            "GET",
            "admin/stats",
            200,
            headers={"Authorization": f"Bearer {self.admin_token}"}
        )
        if success and 'total_users' in response:
            print(f"   Total users: {response['total_users']}")
            print(f"   Pending KYC: {response['pending_kyc']}")
            print(f"   Pending deposits: {response['pending_deposits']}")
            print(f"   Pending withdrawals: {response['pending_withdrawals']}")
            print(f"   Total investments: {response['total_investments']}")
            return True
        return False

    def test_admin_get_users(self):
        """Test admin getting all users"""
        if not self.admin_token:
            return False
        
        success, response = self.run_test(
            "Admin Get Users",
            "GET",
            "admin/users",
            200,
            headers={"Authorization": f"Bearer {self.admin_token}"}
        )
        if success and 'users' in response and 'total' in response:
            print(f"   Found {len(response['users'])} users (total: {response['total']})")
            return True
        return False

    def test_admin_get_user_details(self):
        """Test admin getting specific user details"""
        if not self.admin_token or not self.user_id:
            return False
        
        success, response = self.run_test(
            "Admin Get User Details",
            "GET",
            f"admin/users/{self.user_id}",
            200,
            headers={"Authorization": f"Bearer {self.admin_token}"}
        )
        return success and response.get('id') == self.user_id

    def test_admin_add_user_balance(self):
        """Test admin adding balance to user"""
        if not self.admin_token or not self.user_id:
            return False
        
        success, response = self.run_test(
            "Admin Add User Balance",
            "PUT",
            f"admin/users/{self.user_id}/add-balance?amount=1000&currency=ZAR",
            200,
            headers={"Authorization": f"Bearer {self.admin_token}"}
        )
        return success

    def test_admin_get_kyc_submissions(self):
        """Test admin getting KYC submissions"""
        if not self.admin_token:
            return False
        
        success, response = self.run_test(
            "Admin Get KYC Submissions",
            "GET",
            "admin/kyc",
            200,
            headers={"Authorization": f"Bearer {self.admin_token}"}
        )
        if success and isinstance(response, list):
            print(f"   Found {len(response)} KYC submissions")
            return True
        return False

    def test_admin_approve_kyc(self):
        """Test admin approving KYC"""
        if not self.admin_token or not self.kyc_id:
            return False
        
        success, response = self.run_test(
            "Admin Approve KYC",
            "PUT",
            f"admin/kyc/{self.kyc_id}?status=approved&notes=Test approval",
            200,
            headers={"Authorization": f"Bearer {self.admin_token}"}
        )
        return success

    def test_admin_get_deposits(self):
        """Test admin getting all deposits"""
        if not self.admin_token:
            return False
        
        success, response = self.run_test(
            "Admin Get Deposits",
            "GET",
            "admin/deposits",
            200,
            headers={"Authorization": f"Bearer {self.admin_token}"}
        )
        if success and isinstance(response, list):
            print(f"   Found {len(response)} deposits")
            return True
        return False

    def test_admin_approve_deposit(self):
        """Test admin approving deposit"""
        if not self.admin_token or not self.created_deposit_id:
            return False
        
        success, response = self.run_test(
            "Admin Approve Deposit",
            "PUT",
            f"admin/deposits/{self.created_deposit_id}?status=approved&notes=Test approval",
            200,
            headers={"Authorization": f"Bearer {self.admin_token}"}
        )
        return success

    def test_admin_get_withdrawals(self):
        """Test admin getting all withdrawals"""
        if not self.admin_token:
            return False
        
        success, response = self.run_test(
            "Admin Get Withdrawals",
            "GET",
            "admin/withdrawals",
            200,
            headers={"Authorization": f"Bearer {self.admin_token}"}
        )
        if success and isinstance(response, list):
            print(f"   Found {len(response)} withdrawals")
            return True
        return False

    def test_admin_create_investment_plan(self):
        """Test admin creating investment plan"""
        if not self.admin_token:
            return False
        
        success, response = self.run_test(
            "Admin Create Investment Plan",
            "POST",
            "admin/plans",
            200,
            data={
                "name": "Test Plan",
                "min_amount": 1000,
                "max_amount": 10000,
                "roi_percentage": 20,
                "duration_days": 30,
                "return_frequency": "daily",
                "capital_back": True,
                "currency": "ZAR",
                "featured": False,
                "active": True
            },
            headers={"Authorization": f"Bearer {self.admin_token}"}
        )
        if success and 'id' in response:
            self.created_plan_id = response['id']
            print(f"   Plan created with ID: {self.created_plan_id}")
            return True
        return False

    def test_admin_update_investment_plan(self):
        """Test admin updating investment plan"""
        if not self.admin_token or not self.created_plan_id:
            return False
        
        success, response = self.run_test(
            "Admin Update Investment Plan",
            "PUT",
            f"admin/plans/{self.created_plan_id}",
            200,
            data={
                "name": "Updated Test Plan",
                "roi_percentage": 25,
                "featured": True
            },
            headers={"Authorization": f"Bearer {self.admin_token}"}
        )
        return success and response.get('name') == "Updated Test Plan"

    def test_admin_delete_investment_plan(self):
        """Test admin deleting investment plan"""
        if not self.admin_token or not self.created_plan_id:
            return False
        
        success, response = self.run_test(
            "Admin Delete Investment Plan",
            "DELETE",
            f"admin/plans/{self.created_plan_id}",
            200,
            headers={"Authorization": f"Bearer {self.admin_token}"}
        )
        return success

    def test_admin_create_product(self):
        """Test admin creating gold product"""
        if not self.admin_token:
            return False
        
        success, response = self.run_test(
            "Admin Create Product",
            "POST",
            "admin/products",
            200,
            data={
                "name": "Test Gold Ring",
                "description": "A test gold ring for API testing",
                "price": 5000,
                "currency": "ZAR",
                "category": "rings",
                "image_url": "https://images.unsplash.com/photo-1605100804763-247f67b3557e?w=500",
                "stock": 10,
                "weight_grams": 5.0,
                "purity": "22K",
                "featured": False
            },
            headers={"Authorization": f"Bearer {self.admin_token}"}
        )
        if success and 'id' in response:
            print(f"   Product created with ID: {response['id']}")
            return True
        return False

def main():
    print("💎 Starting Golden Ladies Jewellery API Tests")
    print("=" * 60)
    
    tester = GoldenLadiesAPITester()
    
    # Test sequence
    tests = [
        ("Database Seeding", tester.test_seed_database),
        ("Admin Login", tester.test_admin_login),
        ("User Registration", tester.test_user_registration),
        ("Get Current User", tester.test_get_me),
        ("Get Investment Plans", tester.test_get_investment_plans),
        ("Get Plan by ID", tester.test_get_plan_by_id),
        ("Submit KYC", tester.test_kyc_submit),
        ("Get KYC Status", tester.test_kyc_status),
        ("Get Payment Details", tester.test_get_payment_details),
        ("Create Deposit", tester.test_create_deposit),
        ("Get User Deposits", tester.test_get_user_deposits),
        ("Get Withdrawal Fee", tester.test_get_withdrawal_fee),
        ("Create Withdrawal (No KYC)", tester.test_create_withdrawal_without_kyc),
        ("Get Referral Info", tester.test_get_referral_info),
        ("Get Gold Products", tester.test_get_products),
        ("Get Product by ID", tester.test_get_product_by_id),
        ("Get User Transactions", tester.test_get_transactions),
        ("Admin Stats", tester.test_admin_stats),
        ("Admin Get Users", tester.test_admin_get_users),
        ("Admin Get User Details", tester.test_admin_get_user_details),
        ("Admin Add User Balance", tester.test_admin_add_user_balance),
        ("Admin Get KYC Submissions", tester.test_admin_get_kyc_submissions),
        ("Admin Approve KYC", tester.test_admin_approve_kyc),
        ("Admin Get Deposits", tester.test_admin_get_deposits),
        ("Admin Approve Deposit", tester.test_admin_approve_deposit),
        ("Admin Get Withdrawals", tester.test_admin_get_withdrawals),
        ("Admin Create Investment Plan", tester.test_admin_create_investment_plan),
        ("Admin Update Investment Plan", tester.test_admin_update_investment_plan),
        ("Admin Delete Investment Plan", tester.test_admin_delete_investment_plan),
        ("Admin Create Product", tester.test_admin_create_product),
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
    print("\n" + "=" * 60)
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