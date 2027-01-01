import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { Inventory } from './inventory';

describe('Inventory', () => {
  let http: HttpTestingController;

  beforeEach(async () => {
    localStorage.setItem('ambre-auth-session', JSON.stringify({
      accessToken: 'test-access-token',
      refreshToken: 'test-refresh-token',
      username: 'admin',
      role: 'ROLE_ADMIN'
    }));

    await TestBed.configureTestingModule({
      imports: [Inventory],
      providers: [provideHttpClient(), provideHttpClientTesting()]
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  it('creates, updates, and deletes products through the API', async () => {
    const fixture = TestBed.createComponent(Inventory);
    fixture.detectChanges();
    const component = fixture.componentInstance;
    const listRequest = http.expectOne('http://localhost:8080/core/products/getProducts');
    expect(listRequest.request.headers.get('Authorization')).toBe('Bearer test-access-token');
    listRequest.flush([]);
    const initialCount = component.products.length;
    const image = new File(['image contents'], 'product.png', { type: 'image/png' });
    const productRequest = {
      productName: 'Test product',
      category: 'Electronics',
      price: 1200,
      quantity: 5,
      description: 'A test product description.'
    };

    component.form = {
      id: 0,
      name: productRequest.productName,
      category: productRequest.category,
      sku: 'EL-TEST',
      price: productRequest.price,
      stock: productRequest.quantity,
      description: productRequest.description,
      image: '',
      rating: 0,
      reviews: 0
    };
    component.selectedImage = image;
    component.previewUrl.set('data:image/png;base64,dGVzdA==');
    component.saveProduct();

    const request = http.expectOne('http://localhost:8080/core/products/addProduct');
    expect(request.request.method).toBe('POST');
    expect(request.request.headers.get('Authorization')).toBe('Bearer test-access-token');

    const formData = request.request.body as FormData;
    expect(formData.get('image')).toBe(image);
    const productPart = formData.get('product') as Blob;
    expect(productPart.type).toBe('application/json');
    expect(await productPart.text()).toBe(JSON.stringify(productRequest));

    request.flush({
      productId: 7,
      productName: 'Test product',
      category: 'Electronics',
      price: 1200,
      description: 'A test product description.',
      imageUrl: '/images/test-product.png',
      inventory: { inventoryId: 9, quantity: 5 }
    });

    expect(component.products).toHaveLength(initialCount + 1);
    expect(component.products[component.products.length - 1]).toEqual(expect.objectContaining({
      name: 'Test product',
      sku: '',
      image: 'http://localhost:8080/core/images/test-product.png'
    }));

    const addedProduct = component.products[component.products.length - 1];
    component.editProduct(addedProduct);
    component.form.stock = 9;
    component.form.description = 'Updated product description.';
    component.saveProduct();

    const updateRequest = http.expectOne('http://localhost:8080/core/products/updateProduct/7');
    expect(updateRequest.request.method).toBe('PUT');
    expect(updateRequest.request.headers.get('Authorization')).toBe('Bearer test-access-token');
    expect(updateRequest.request.body).toEqual({
      productName: 'Test product',
      category: 'Electronics',
      price: 1200,
      quantity: 9,
      description: 'Updated product description.'
    });
    updateRequest.flush({
      productId: 7,
      productName: 'Test product',
      category: 'Electronics',
      price: 1200,
      quantity: 9,
      description: 'Updated product description.',
      imageUrl: '/images/test-product.png'
    });

    expect(component.products[component.products.length - 1].stock).toBe(9);
    expect(component.products[component.products.length - 1].description).toBe('Updated product description.');

    vi.spyOn(window, 'confirm').mockReturnValue(true);
    component.deleteProduct(component.products[component.products.length - 1]);
    const deleteRequest = http.expectOne('http://localhost:8080/core/products/deleteProduct/7');
    expect(deleteRequest.request.method).toBe('DELETE');
    expect(deleteRequest.request.headers.get('Authorization')).toBe('Bearer test-access-token');
    deleteRequest.flush({
      message: 'Product deleted successfully',
      isSuccess: true
    });

    expect(component.products).toHaveLength(initialCount);
  });

  it('does not send a delete request when confirmation is declined', () => {
    const component = TestBed.createComponent(Inventory).componentInstance;
    const product = {
      id: 7,
      name: 'Test product',
      category: 'Electronics',
      sku: '',
      price: 1200,
      stock: 5,
      description: 'A test product.',
      image: '',
      rating: 0,
      reviews: 0
    };
    vi.spyOn(window, 'confirm').mockReturnValue(false);

    component.deleteProduct(product);

    http.expectNone('http://localhost:8080/core/products/deleteProduct/7');
    expect(component.deletingProductId()).toBeNull();
  });

  it('updates the image preview after the file reader finishes', async () => {
    const fixture = TestBed.createComponent(Inventory);
    const component = fixture.componentInstance;
    component.openAddModal();
    fixture.detectChanges();
    http.expectOne('http://localhost:8080/core/products/getProducts').flush([]);
    vi.spyOn(FileReader.prototype, 'readAsDataURL').mockImplementation(function (this: FileReader) {
      setTimeout(() => {
        Object.defineProperty(this, 'result', {
          configurable: true,
          value: 'data:image/png;base64,dGVzdA=='
        });
        this.onload?.call(this, new ProgressEvent('load') as ProgressEvent<FileReader>);
      }, 0);
    });

    const file = new File(['image contents'], 'product.png', { type: 'image/png' });
    const input = {
      files: [file],
      value: 'product.png'
    } as unknown as HTMLInputElement;
    component.onImageSelected({ target: input } as unknown as Event);

    await new Promise(resolve => setTimeout(resolve, 0));
    await fixture.whenStable();

    expect(component.readingImage()).toBe(false);
    expect(component.previewUrl()).toMatch(/^data:image\/png;base64,/);
    expect(fixture.nativeElement.textContent).toContain('product.png');
  });
});
