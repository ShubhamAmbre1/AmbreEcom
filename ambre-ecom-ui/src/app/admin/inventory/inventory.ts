import { CommonModule } from '@angular/common';
import { Component, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Product } from '../../products/product-data';
import { ProductCatalogStore } from '../../products/product-catalog-store';
import { ProductApiService } from '../../products/product-api.service';

@Component({
  selector: 'app-inventory',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './inventory.html',
  styleUrl: './inventory.css'
})
export class Inventory implements OnDestroy, OnInit {
  private readonly catalog = inject(ProductCatalogStore);
  private readonly productApi = inject(ProductApiService);

  form: Product = this.emptyProduct();
  editingId: number | null = null;
  readonly modalOpen = signal(false);
  readonly savingProduct = signal(false);
  readonly saveError = signal('');
  readonly deletingProductId = signal<number | null>(null);
  readonly deleteError = signal('');
  selectedImage: File | null = null;
  readonly previewUrl = signal<string | null>(null);
  readonly imageError = signal('');
  readonly readingImage = signal(false);
  private imageReader: FileReader | null = null;

  get products(): Product[] {
    return this.catalog.products();
  }

  get loadingProducts(): boolean {
    return this.catalog.loading();
  }

  get loadError(): string {
    return this.catalog.loadError();
  }

  get lowStockCount(): number {
    return this.products.filter(product => product.stock < 5).length;
  }

  get imagePreview(): string {
    return this.previewUrl() ?? this.form.image;
  }

  openAddModal(): void {
    this.clearForm();
    this.modalOpen.set(true);
  }

  ngOnInit(): void {
    this.catalog.load();
  }

  editProduct(product: Product): void {
    this.clearForm();
    this.form = { ...product };
    this.editingId = product.id;
    this.modalOpen.set(true);
  }

  onImageSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    this.imageError.set('');

    if (!file) {
      return;
    }
    if (file.type !== 'image/jpeg' && file.type !== 'image/png') {
      this.imageError.set('Choose a JPG or PNG image.');
      input.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      this.imageError.set('Image must be 5 MB or smaller.');
      input.value = '';
      return;
    }

    this.imageReader?.abort();
    this.selectedImage = file;
    this.previewUrl.set(null);
    this.readingImage.set(true);

    const reader = new FileReader();
    this.imageReader = reader;
    reader.onload = () => {
      if (this.imageReader !== reader) {
        return;
      }
      const previewUrl = typeof reader.result === 'string' ? reader.result : null;
      this.previewUrl.set(previewUrl);
      this.imageError.set(previewUrl ? '' : 'Could not read this image. Try another file.');
      this.readingImage.set(false);
    };
    reader.onerror = () => {
      if (this.imageReader !== reader) {
        return;
      }
      this.imageError.set('Could not read this image. Try another file.');
      this.readingImage.set(false);
      this.imageReader = null;
    };
    reader.readAsDataURL(file);
  }

  saveProduct(): void {
    const name = this.form.name.trim();
    const description = this.form.description.trim();
    if (!name || !description || this.form.price < 0 || this.form.stock < 0) {
      return;
    }
    if (this.readingImage()) {
      this.imageError.set('Wait for the image preview to finish loading.');
      return;
    }
    if (this.editingId !== null) {
      this.saveError.set('');
      this.savingProduct.set(true);
      this.productApi.updateProduct(this.editingId, {
        productName: name,
        category: this.form.category,
        price: this.form.price,
        quantity: this.form.stock,
        description
      }).subscribe({
        next: product => {
          this.savingProduct.set(false);
          this.catalog.update(product);
          this.closeModal();
        },
        error: error => {
          this.savingProduct.set(false);
          this.saveError.set(
            error.error?.message || 'Could not update product. Please try again.'
          );
        }
      });
      return;
    }

    const image = this.selectedImage;
    if (!image) {
      this.imageError.set('Choose an image from your computer.');
      return;
    }

    this.saveError.set('');
    this.savingProduct.set(true);
    this.productApi.addProduct({
      productName: name,
      category: this.form.category,
      price: this.form.price,
      quantity: this.form.stock,
      description
    }, image).subscribe({
      next: product => this.onProductAdded(product),
      error: error => {
        this.savingProduct.set(false);
        this.saveError.set(
          error.error?.message || 'Could not add product. Please try again.'
        );
      }
    });
  }

  deleteProduct(product: Product): void {
    if (!window.confirm(`Delete "${product.name}"? This action cannot be undone.`)) {
      return;
    }

    if (this.deletingProductId() !== null) {
      return;
    }

    this.deleteError.set('');
    this.deletingProductId.set(product.id);
    this.productApi.deleteProduct(product.id).subscribe({
      next: response => {
        this.deletingProductId.set(null);
        if (response.isSuccess) {
          this.catalog.remove(product.id);
        } else {
          this.deleteError.set(response.message || 'Could not delete product.');
        }
      },
      error: error => {
        this.deletingProductId.set(null);
        this.deleteError.set(
          error.error?.message || 'Could not delete product. Please try again.'
        );
      }
    });
  }

  closeModal(): void {
    if (this.savingProduct()) {
      return;
    }
    this.clearForm();
    this.modalOpen.set(false);
  }

  ngOnDestroy(): void {
    this.imageReader?.abort();
  }

  private clearForm(): void {
    this.imageReader?.abort();
    this.imageReader = null;
    this.form = this.emptyProduct();
    this.editingId = null;
    this.selectedImage = null;
    this.previewUrl.set(null);
    this.readingImage.set(false);
    this.imageError.set('');
    this.saveError.set('');
  }

  private emptyProduct(): Product {
    return {
      id: 0,
      name: '',
      category: 'Electronics',
      sku: '',
      price: 0,
      stock: 0,
      description: '',
      image: '',
      rating: 0,
      reviews: 0
    };
  }

  private onProductAdded(product: Product): void {
    this.savingProduct.set(false);
    this.catalog.add(product);
    this.closeModal();
  }
}
