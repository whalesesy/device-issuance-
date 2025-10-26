__version__ = '1.0.0'

import os
import django
from django.core.management import execute_from_command_line

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

def create_superuser():
    from django.contrib.auth import get_user_model
    User = get_user_model()
    
    if not User.objects.filter(username='admin').exists():
        User.objects.create_superuser(
            username='admin',
            email='admin@company.co.ke',
            password='admin123',
            role='admin',
            first_name='ICT',
            last_name='Admin'
        )
        print("Superuser created: admin / admin123")

def create_sample_data():
    from django.contrib.auth import get_user_model
    User = get_user_model()
    
    # Create sample users
    users_data = [
        {
            'username': 'approver1',
            'email': 'approver@company.co.ke',
            'password': 'approver123',
            'first_name': 'Jane',
            'last_name': 'Approver',
            'role': 'approver'
        },
        {
            'username': 'user1',
            'email': 'user@company.co.ke',
            'password': 'user123',
            'first_name': 'John',
            'last_name': 'User',
            'role': 'user'
        }
    ]
    
    for user_data in users_data:
        if not User.objects.filter(username=user_data['username']).exists():
            User.objects.create_user(**user_data)
    
    print("Sample data created")

if __name__ == '__main__':
    print("Running migrations...")
    execute_from_command_line(['manage.py', 'migrate'])
    
    print("Creating superuser...")
    create_superuser()
    
    print("Creating sample data...")
    create_sample_data()
    
    print("Setup completed successfully!")